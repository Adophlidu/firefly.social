import { SUFFIX_NAMES } from '@dimensiondev/constants/computed';

import { getCropRect, type ImageCropState } from '#/image-crop/cropMath.js';

const LOSSLESS_TYPES = ['image/png', 'image/webp'];

/** Canvas can't encode every input type (gif, heic, ...), so anything else becomes JPEG. */
export function resolveCropOutputType(mimeType: string) {
    return LOSSLESS_TYPES.includes(mimeType) ? mimeType : 'image/jpeg';
}

function renameForType(name: string, type: string) {
    const extension = Object.entries(SUFFIX_NAMES).find(([mime]) => mime === type)?.[1] ?? 'jpg';
    const base = name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name;
    return `${base}.${extension}`;
}

/** Draws the crop of `file` onto a canvas and returns it as a new file. */
export async function cropImageFile(file: File, state: ImageCropState) {
    const bitmap = await createImageBitmap(file);
    try {
        const rect = getCropRect(state, bitmap.width, bitmap.height);
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas 2D context is unavailable');
        context.drawImage(bitmap, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height);

        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, resolveCropOutputType(file.type), 0.92),
        );
        if (!blob) throw new Error('Failed to encode the cropped image');

        // toBlob falls back to PNG for types the browser can't encode (WebP in Safari)
        const type = blob.type || 'image/png';
        return {
            file: new File([blob], renameForType(file.name, type), { type, lastModified: Date.now() }),
            width,
            height,
        };
    } finally {
        bitmap.close();
    }
}
