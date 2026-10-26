import { describe, expect, it } from 'vitest';

import { parseProxyImageContentType } from '#/helpers/parseProxyImageContentType.js';

describe('parseProxyImageContentType', () => {
    it('passes image types through as a bare, lower-cased media type', () => {
        expect(parseProxyImageContentType('image/png')).toBe('image/png');
        expect(parseProxyImageContentType('Image/JPEG; charset=binary')).toBe('image/jpeg');
        expect(parseProxyImageContentType('image/svg+xml')).toBe('image/svg+xml');
        expect(parseProxyImageContentType('image/vnd.microsoft.icon')).toBe('image/vnd.microsoft.icon');
    });

    it('falls back to octet-stream for a missing or untyped body', () => {
        expect(parseProxyImageContentType(null)).toBe('application/octet-stream');
        expect(parseProxyImageContentType('')).toBe('application/octet-stream');
        expect(parseProxyImageContentType('application/octet-stream')).toBe('application/octet-stream');
    });

    it('rejects types that a browser could render as a document or run as script', () => {
        expect(parseProxyImageContentType('text/html')).toBeNull();
        expect(parseProxyImageContentType('text/html; charset=utf-8')).toBeNull();
        expect(parseProxyImageContentType('application/javascript')).toBeNull();
        expect(parseProxyImageContentType('application/xhtml+xml')).toBeNull();
        expect(parseProxyImageContentType('application/json')).toBeNull();
        expect(parseProxyImageContentType('image/')).toBeNull();
    });
});
