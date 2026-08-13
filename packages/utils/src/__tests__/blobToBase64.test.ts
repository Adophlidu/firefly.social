import { describe, expect, it } from 'vitest';

import { blobToBase64 } from '../blobToBase64';

describe('blobToBase64', () => {
    it('encodes the blob bytes as a base64 data URI with the blob mime type', async () => {
        const blob = new Blob(['hello'], { type: 'text/plain' });
        const result = await blobToBase64(blob);
        expect(result).toBe(`data:text/plain;base64,${btoa('hello')}`);
    });

    it('falls back to application/octet-stream when the blob has no type', async () => {
        const blob = new Blob(['hello']);
        const result = await blobToBase64(blob);
        expect(result.startsWith('data:application/octet-stream;base64,')).toBe(true);
    });
});
