import { describe, expect, it } from 'vitest';

import {
    buildImageUserContent,
    filesFromDataTransfer,
    isAcceptedImageType,
    isHeicImageType,
    MAX_CHAT_IMAGES,
} from '#/lib/imageAttachments.js';

describe('isAcceptedImageType', () => {
    it('accepts jpeg, png, webp, gif, and heic', () => {
        expect(isAcceptedImageType('image/jpeg')).toBe(true);
        expect(isAcceptedImageType('image/png')).toBe(true);
        expect(isAcceptedImageType('image/webp')).toBe(true);
        expect(isAcceptedImageType('image/gif')).toBe(true);
        expect(isAcceptedImageType('image/heic')).toBe(true);
        expect(isHeicImageType('image/heif')).toBe(true);
        expect(isAcceptedImageType('application/pdf')).toBe(false);
        expect(isAcceptedImageType('video/mp4')).toBe(false);
    });
});

describe('buildImageUserContent', () => {
    it('omits the text part when the prompt is empty', () => {
        const bytes = new Uint8Array([1, 2, 3]);
        const parts = buildImageUserContent('', [{ bytes, mediaType: 'image/png', filename: 'shot.png' }]);
        expect(parts).toHaveLength(1);
        expect(parts[0]).toMatchObject({ type: 'file', mediaType: 'image/png', filename: 'shot.png' });
        expect(parts[0]?.type === 'file' && parts[0].data).toMatch(/^data:image\/png;base64,/);
    });

    it('puts text first, then one file part per image', () => {
        const parts = buildImageUserContent('what is this?', [
            { bytes: new Uint8Array([1]), mediaType: 'image/jpeg', filename: 'a.jpg' },
            { bytes: new Uint8Array([2]), mediaType: 'image/png', filename: 'b.png' },
        ]);
        expect(parts[0]).toEqual({ type: 'text', text: 'what is this?' });
        expect(parts).toHaveLength(3);
        expect(parts[1]).toMatchObject({ type: 'file', filename: 'a.jpg' });
        expect(parts[2]).toMatchObject({ type: 'file', filename: 'b.png' });
    });
});

describe('filesFromDataTransfer', () => {
    it('returns an empty list when the transfer is missing', () => {
        expect(filesFromDataTransfer(null)).toEqual([]);
    });
});

describe('limits', () => {
    it('caps a turn at four images', () => {
        expect(MAX_CHAT_IMAGES).toBe(4);
    });
});
