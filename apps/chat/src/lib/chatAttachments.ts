import { compressImage } from '@dimensiondev/utils/compressImage';
import { createDataUrlFilePart, type SendTurnInput } from 'eve/client';

export const MAX_CHAT_ATTACHMENTS = 10;
// Applies to the picked file; non-image files go out as-is, base64 in the turn request.
const MAX_CHAT_ATTACHMENT_BYTES = 10 * 1024 * 1024;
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
}

type ChatAttachmentError =
    | { readonly kind: 'empty'; readonly filename: string }
    | { readonly kind: 'too-large'; readonly filename: string }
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

export function buildAttachmentUserContent(
    text: string,
    files: ReadonlyArray<Pick<ChatAttachmentDraft, 'bytes' | 'mediaType' | 'filename'>>,
): Exclude<SendTurnInput['message'], string | undefined> {
    const parts: Exclude<SendTurnInput['message'], string | undefined> = [];
    if (text) parts.push({ type: 'text', text });

    for (const file of files) {
        parts.push(
            createDataUrlFilePart({
                bytes: file.bytes,
                mediaType: file.mediaType,
                filename: file.filename,
            }),
        );
    }

    return parts;
}

export async function prepareChatAttachment(file: File): Promise<PreparedChatAttachment> {
    if (file.size === 0) return { ok: false, error: { kind: 'empty', filename: file.name } };

    if (file.size > MAX_CHAT_ATTACHMENT_BYTES) {
        return { ok: false, error: { kind: 'too-large', filename: file.name } };
    }

    const type = resolveAttachmentMediaType(file);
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
