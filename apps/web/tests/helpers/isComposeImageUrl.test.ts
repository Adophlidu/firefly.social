import { describe, expect, it } from 'vitest';

import { isComposeImageUrl } from '#/helpers/isComposeImageUrl.js';

describe('isComposeImageUrl', () => {
    it('allows http(s) URLs and base64 image data URLs', () => {
        expect(isComposeImageUrl('https://cdn.example/a.png')).toBe(true);
        expect(isComposeImageUrl('http://localhost:3000/a.png')).toBe(true);
        expect(isComposeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
        expect(isComposeImageUrl('data:image/jpeg;base64,/9j/4AAQ=')).toBe(true);
        expect(isComposeImageUrl('data:image/webp;base64,UklGR=')).toBe(true);
    });

    it('rejects other schemes and non-image data URLs', () => {
        expect(isComposeImageUrl('javascript:alert(1)')).toBe(false);
        expect(isComposeImageUrl('file:///etc/passwd')).toBe(false);
        expect(isComposeImageUrl('//evil.example/a.png')).toBe(false);
        expect(isComposeImageUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
        expect(isComposeImageUrl('data:image/svg+xml,<svg></svg>')).toBe(false);
        expect(isComposeImageUrl('blob:https://firefly.social/uuid')).toBe(false);
        expect(isComposeImageUrl('')).toBe(false);
        expect(isComposeImageUrl(undefined)).toBe(false);
    });
});
