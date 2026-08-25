import { describe, expect, it } from 'vitest';

import { inlineCodeHttpUrl, remoteImageUrl, sanitizeUrl } from '#/markdownSafeUrl.js';

describe('sanitizeUrl', () => {
    it('allows http, https, and mailto', () => {
        expect(sanitizeUrl('https://example.com/path')).toBe('https://example.com/path');
        expect(sanitizeUrl('http://127.0.0.1:3199/?demo=1')).toBe('http://127.0.0.1:3199/?demo=1');
        expect(sanitizeUrl('mailto:dev@example.com')).toBe('mailto:dev@example.com');
    });

    it('rejects relative destinations and unsafe schemes', () => {
        const javascriptUrl = ['javascript', 'alert(1)'].join(':');
        expect(sanitizeUrl('/local/path')).toBe('');
        expect(sanitizeUrl(javascriptUrl)).toBe('');
        expect(sanitizeUrl('data:text/html,hi')).toBe('');
    });

    it('allows same-document footnote fragments', () => {
        expect(sanitizeUrl('#user-content-fn-1')).toBe('#user-content-fn-1');
        expect(sanitizeUrl('#user-content-fnref-2')).toBe('#user-content-fnref-2');
        expect(sanitizeUrl('#')).toBe('');
        expect(sanitizeUrl('#/javascript:alert(1)')).toBe('');
    });
});

describe('remoteImageUrl', () => {
    it('accepts only absolute HTTP(S)', () => {
        expect(remoteImageUrl('https://example.com/secure.png')).toBe('https://example.com/secure.png');
        expect(remoteImageUrl('http://example.com/plain.png')).toBe('http://example.com/plain.png');
        expect(remoteImageUrl('mailto:dev@example.com')).toBeUndefined();
        expect(remoteImageUrl('/local.png')).toBeUndefined();
    });
});

describe('inlineCodeHttpUrl', () => {
    it('promotes exact HTTP(S) tokens and ignores padded or mixed values', () => {
        const localUrl = 'http://127.0.0.1:3199/?demo=1';
        expect(inlineCodeHttpUrl(localUrl)).toBe(localUrl);
        expect(inlineCodeHttpUrl(`  ${localUrl}  `)).toBeUndefined();
        expect(inlineCodeHttpUrl(`curl ${localUrl}`)).toBeUndefined();
        expect(inlineCodeHttpUrl(['javascript', 'alert(1)'].join(':'))).toBeUndefined();
        expect(inlineCodeHttpUrl('mailto:dev@example.com')).toBeUndefined();
    });
});
