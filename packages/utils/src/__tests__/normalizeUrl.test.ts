import { describe, expect, test } from 'vitest';

import { normalizeUrl } from '../normalizeUrl';

describe('normalizeUrl', () => {
    test('prepends https:// when the url has no scheme', () => {
        expect(normalizeUrl('example.com')).toBe('https://example.com/');
    });

    test('keeps an existing https:// scheme', () => {
        expect(normalizeUrl('https://example.com')).toBe('https://example.com/');
    });

    test('keeps an existing http:// scheme', () => {
        expect(normalizeUrl('http://example.com')).toBe('http://example.com/');
    });

    test('preserves path and query string', () => {
        expect(normalizeUrl('example.com/foo?bar=baz')).toBe('https://example.com/foo?bar=baz');
    });

    test('throws for an invalid url', () => {
        expect(() => normalizeUrl('not a url')).toThrow();
    });
});
