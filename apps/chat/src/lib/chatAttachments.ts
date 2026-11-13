import type { ComposerAttachmentUpload } from '@dimensiondev/ui/ComposerImageStrip';
import { compressImage } from '@dimensiondev/utils/compressImage';
import type { SendTurnInput } from 'eve/client';

import {
    artifactContentUrl,
    deleteArtifact,
    isAcceptedArtifactFile,
    MAX_ARTIFACT_BYTES,
    uploadArtifact,
} from '#/lib/artifacts.js';

export const MAX_CHAT_ATTACHMENTS = 10;
// Applies to the picked file; non-image files are uploaded to the library as-is.
const MAX_CHAT_ATTACHMENT_BYTES = MAX_ARTIFACT_BYTES;
const MAX_CHAT_IMAGE_ENCODED_BYTES = 4 * 1024 * 1024;
const MAX_CHAT_IMAGE_EDGE = 2048;

const COMPRESSIBLE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const HEIC_TYPES = new Set(['image/heic', 'image/heif']);

// Browsers leave `File.type` empty for many document extensions.
const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    heic: 'image/heic',
    heif: 'image/heif',
    pdf: 'application/pdf',
    txt: 'text/plain',
    md: 'text/markdown',
    markdown: 'text/markdown',
    csv: 'text/csv',
    tsv: 'text/tab-separated-values',
    json: 'application/json',
    xml: 'application/xml',
    html: 'text/html',
    htm: 'text/html',
    yaml: 'application/yaml',
    yml: 'application/yaml',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export interface ChatAttachmentDraft {
    readonly id: string;
    readonly filename: string;
    readonly mediaType: string;
    readonly previewUrl: string;
    readonly bytes: Uint8Array;
    readonly size: number;
    /** Where the message's file part points, once the file is in the library. A draft without it cannot be sent. */
    readonly artifactUrl?: string;
    /** Set when this composer uploaded the file, so removing the draft removes it. A library file handed over has none. */
    readonly uploadedArtifactId?: string;
}

type ChatAttachmentError =
    | { readonly kind: 'empty'; readonly filename: string }
    | { readonly kind: 'too-large'; readonly filename: string }
    | { readonly kind: 'unsupported'; readonly filename: string }
    | { readonly kind: 'read-failed'; readonly filename: string };

export type PreparedChatAttachment =
    | { readonly ok: true; readonly draft: ChatAttachmentDraft }
    | { readonly ok: false; readonly error: ChatAttachmentError };

export function isHeicImageType(type: string): boolean {
    return HEIC_TYPES.has(type);
}

/** Images the composer re-encodes before sending; everything else is sent untouched. */
export function isCompressibleImageType(type: string): boolean {
    return COMPRESSIBLE_IMAGE_TYPES.has(type) || isHeicImageType(type);
}

export function resolveAttachmentMediaType(file: Pick<File, 'name' | 'type'>): string {
    if (file.type) return file.type;
    const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() : undefined;
    return (ext && MIME_BY_EXTENSION[ext]) || 'application/octet-stream';
}

export function hasUnfinishedChatAttachment(files: readonly Pick<ChatAttachmentDraft, 'artifactUrl'>[]): boolean {
    return files.some((file) => !file.artifactUrl);
}

/** Uploads the file to the library and resolves to what the draft needs to be sent. */
export async function uploadChatAttachment(
    file: Pick<ChatAttachmentDraft, 'bytes' | 'mediaType' | 'filename'>,
    options: {
        isPrivate?: boolean;
        signal?: AbortSignal;
        /** Called once per whole percent, so a caller can put it in state. */
        onUploadChange: (upload: ComposerAttachmentUpload) => void;
    },
): Promise<{ artifactUrl: string; uploadedArtifactId: string }> {
    const blob = new Blob([file.bytes as Uint8Array<ArrayBuffer>], { type: file.mediaType });
    let reported = -1;
    const artifact = await uploadArtifact(blob, {
        filename: file.filename,
        source: 'chat',
        isPrivate: options.isPrivate,
        signal: options.signal,
        onProgress: (fraction) => {
            const percent = Math.floor(fraction * 100);
            if (percent === reported) return;
            reported = percent;
            // Every byte is sent; the agent still has to store the file and draw its thumbnail.
            options.onUploadChange(
                percent >= 100 ? { status: 'processing' } : { status: 'uploading', progress: fraction },
            );
        },
    });
    if (options.signal?.aborted) {
        // The abort lost the race with the response, so nothing holds this file any more.
        void deleteArtifact(artifact.artifactId).catch(() => undefined);
        throw new DOMException('Upload aborted', 'AbortError');
    }
    return {
        // Pinned, so the message keeps pointing at these bytes after a later version.
        artifactUrl: artifactContentUrl(artifact.artifactId, artifact.latestVersion),
        uploadedArtifactId: artifact.artifactId,
    };
}

export function buildAttachmentUserContent(
    text: string,
    files: readonly Pick<ChatAttachmentDraft, 'mediaType' | 'filename' | 'artifactUrl'>[],
): Exclude<SendTurnInput['message'], string | undefined> {
    const parts: Exclude<SendTurnInput['message'], string | undefined> = [];
    if (text) parts.push({ type: 'text', text });

    for (const file of files) {
        if (!file.artifactUrl) throw new Error(`${file.filename} has not finished uploading`);
        parts.push({ type: 'file', data: file.artifactUrl, mediaType: file.mediaType, filename: file.filename });
    }

    return parts;
}

export async function prepareChatAttachment(file: File): Promise<PreparedChatAttachment> {
    if (file.size === 0) return { ok: false, error: { kind: 'empty', filename: file.name } };

    if (file.size > MAX_CHAT_ATTACHMENT_BYTES) {
        return { ok: false, error: { kind: 'too-large', filename: file.name } };
    }

    const type = resolveAttachmentMediaType(file);
    // HEIC is re-encoded as JPEG below, which the library does take.
    if (!isHeicImageType(type) && !isAcceptedArtifactFile(file.name)) {
        return { ok: false, error: { kind: 'unsupported', filename: file.name } };
    }

    const compressible = isCompressibleImageType(type);
    try {
        const encoded = compressible
            ? await encodeChatImage(file, type)
            : new File([file], file.name, { type, lastModified: file.lastModified });
        const bytes = new Uint8Array(await encoded.arrayBuffer());
        // Compression could not get it under the encoded cap; the 10 MB toast would mislead.
        if (compressible && bytes.byteLength > MAX_CHAT_IMAGE_ENCODED_BYTES) {
            return { ok: false, error: { kind: 'read-failed', filename: file.name } };
        }
        return {
            ok: true,
            draft: {
                id: crypto.randomUUID(),
                filename: encoded.name,
                mediaType: encoded.type || type,
                previewUrl: URL.createObjectURL(encoded),
                bytes,
                size: encoded.size,
            },
        };
    } catch {
        return { ok: false, error: { kind: 'read-failed', filename: file.name } };
    }
}

async function encodeChatImage(file: File, type: string): Promise<File> {
    if (type === 'image/gif' && file.size <= MAX_CHAT_IMAGE_ENCODED_BYTES) return file;

    const format = isHeicImageType(type) || type === 'image/gif' ? 'image/jpeg' : type;
    const result = await compressImage(file, {
        maxWidth: MAX_CHAT_IMAGE_EDGE,
        maxHeight: MAX_CHAT_IMAGE_EDGE,
        maxSize: MAX_CHAT_IMAGE_ENCODED_BYTES,
        format,
    });
    if (isHeicImageType(type)) {
        return new File([result.file], replaceExtension(file.name, 'jpg'), {
            type: 'image/jpeg',
            lastModified: file.lastModified,
        });
    }
    return result.file;
}

function replaceExtension(name: string, ext: string): string {
    if (!name.includes('.')) return `${name}.${ext}`;
    return `${name.slice(0, name.lastIndexOf('.'))}.${ext}`;
}
