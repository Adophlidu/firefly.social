import { describe, expect, test } from 'vitest';

import { getLinkDestinationHost } from '#/helpers/getLinkDestinationHost.js';

describe('getLinkDestinationHost', () => {
    test('returns the host of an absolute link', () => {
        expect(getLinkDestinationHost('https://example.com/path?q=1#hash')).toBe('example.com');
        expect(getLinkDestinationHost('http://example.com:8080/')).toBe('example.com:8080');
    });

    test('ignores userinfo that imitates a trusted host', () => {
        expect(getLinkDestinationHost('https://firefly.social@evil.example/login')).toBe('evil.example');
        expect(getLinkDestinationHost('https://firefly.social:pass@evil.example')).toBe('evil.example');
    });

    test('resolves protocol-relative and backslash links like the browser', () => {
        expect(getLinkDestinationHost('//evil.example/a')).toBe('evil.example');
        expect(getLinkDestinationHost('/\\evil.example/a')).toBe('evil.example');
        expect(getLinkDestinationHost('\\\\evil.example/a')).toBe('evil.example');
    });

    test('shows an internationalized host in its ASCII form', () => {
        // Cyrillic "а" in place of the Latin one
        expect(getLinkDestinationHost('https://fаcebook.com')).toBe('xn--fcebook-2fg.com');
    });

    test('lowercases the host and drops surrounding whitespace', () => {
        expect(getLinkDestinationHost('  HTTPS://Example.COM/A \n')).toBe('example.com');
    });

    test('returns null when the link has no host', () => {
        expect(getLinkDestinationHost('javascript:alert(1)')).toBeNull();
        expect(getLinkDestinationHost('data:text/html,hi')).toBeNull();
        expect(getLinkDestinationHost('https://')).toBeNull();
    });
});
