import { describe, expect, it } from 'vitest';

import { isCroppableImage } from '#/helpers/isCroppableImage.js';
import type { MediaObject } from '#/types/compose.js';

function media(file: File, extra: Partial<MediaObject> = {}): MediaObject {
    return { id: 'id', file, mimeType: file.type, ...extra };
}

const png = new File(['x'], 'a.png', { type: 'image/png' });

describe('isCroppableImage', () => {
    it('accepts a local still image', () => {
        expect(isCroppableImage(media(png))).toBe(true);
    });

    it('rejects GIFs, Lucky drop covers and images without local bytes', () => {
        expect(isCroppableImage(media(new File(['x'], 'a.gif', { type: 'image/gif' })))).toBe(false);
        expect(isCroppableImage(media(png, { isRpPayloadImage: true }))).toBe(false);
        expect(isCroppableImage(media(new File([], 'a.png', { type: 'image/png' })))).toBe(false);
    });

    it('judges a cropped image by its original file', () => {
        const cropped = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
        expect(isCroppableImage(media(cropped, { originalFile: png }))).toBe(true);
    });
});
