import { compressImage } from '@dimensiondev/utils/compressImage';
import { createDataUrlFilePart, type SendTurnPayload } from 'eve/client';

export const MAX_CHAT_IMAGES = 4;
export const MAX_CHAT_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_CHAT_IMAGE_ENCODED_BYTES = 4 * 1024 * 1024;
export const MAX_CHAT_IMAGE_EDGE = 2048;

export const CHAT_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif';

const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const HEIC_TYPES = new Set(['image/heic', 'image/heif']);

export interface ImageAttachmentDraft {
    readonly id: string;
    readonly filename: string;
    readonly mediaType: string;
    readonly previewUrl: string;
    readonly bytes: Uint8Array;
    readonly size: number;
}

export type ImageAttachmentError =
    | { readonly kind: 'too-many' }
    | { readonly kind: 'unsupported-type'; readonly filename: string }
    | { readonly kind: 'too-large'; readonly filename: string }
    | { readonly kind: 'compress-failed'; readonly filename: string };

export type PreparedImageAttachment =
    | { readonly ok: true; readonly draft: ImageAttachmentDraft }
    | { readonly ok: false; readonly error: ImageAttachmentError };

export function isHeicImageType(type: string): boolean {
    return HEIC_TYPES.has(type);
}

export function isAcceptedImageType(type: string): boolean {
    return ACCEPTED_IMAGE_TYPES.has(type) || isHeicImageType(type);
}

export function filesFromDataTransfer(data: DataTransfer | null): File[] {
    if (!data) return [];
    if (data.files.length > 0) return Array.from(data.files);

    const files: File[] = [];
    for (const item of data.items) {
        if (item.kind !== 'file') continue;
        const file = item.getAsFile();
        if (file) files.push(file);
    }

    return files;
}

export function buildImageUserContent(
    text: string,
    files: ReadonlyArray<Pick<ImageAttachmentDraft, 'bytes' | 'mediaType' | 'filename'>>,
): Exclude<SendTurnPayload['message'], string | undefined> {
    const parts: Exclude<SendTurnPayload['message'], string | undefined> = [];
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

export async function prepareImageAttachment(file: File): Promise<PreparedImageAttachment> {
    const type = file.type || mimeFromFilename(file.name);
    if (!isAcceptedImageType(type)) {
        return { ok: false, error: { kind: 'unsupported-type', filename: file.name } };
    }
    if (file.size > MAX_CHAT_IMAGE_BYTES) {
        return { ok: false, error: { kind: 'too-large', filename: file.name } };
    }

    try {
        const encoded = await encodeChatImage(file, type);
        const bytes = new Uint8Array(await encoded.arrayBuffer());
        if (bytes.byteLength > MAX_CHAT_IMAGE_ENCODED_BYTES) {
            return { ok: false, error: { kind: 'too-large', filename: file.name } };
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
        return { ok: false, error: { kind: 'compress-failed', filename: file.name } };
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

function mimeFromFilename(name: string): string {
    const ext = name.split('.').pop()?.toLowerCase();
    if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    if (ext === 'gif') return 'image/gif';
    if (ext === 'heic') return 'image/heic';
    if (ext === 'heif') return 'image/heif';
    return '';
}

function replaceExtension(name: string, ext: string): string {
    if (!name.includes('.')) return `${name}.${ext}`;
    return `${name.slice(0, name.lastIndexOf('.'))}.${ext}`;
}
