import { describe, expect, test } from 'vitest';

import { isTrustedUrl } from '#/helpers/isTrustedUrl.js';

describe('isTrustedUrl', () => {
    test('trusts non-string href objects (e.g. Next UrlObject)', () => {
        expect(isTrustedUrl({ pathname: '/profile/x/abc' })).toBe(true);
    });

    test('trusts relative paths', () => {
        expect(isTrustedUrl('/profile/x/abc')).toBe(true);
    });

    test('trusts protocol-relative-looking non-http strings', () => {
        expect(isTrustedUrl('mailto:someone@example.com')).toBe(true);
    });

    test('trusts an exact listed host', () => {
        expect(isTrustedUrl('https://etherscan.io/tx/0x1')).toBe(true);
    });

    test('trusts a subdomain of a listed host', () => {
        expect(isTrustedUrl('https://www.reddit.com/r/x')).toBe(true);
    });

    test('does not trust an unrelated host', () => {
        expect(isTrustedUrl('https://evil-phishing-site.com')).toBe(false);
    });

    test('does not trust a host that merely starts with a trusted name (no dot boundary)', () => {
        expect(isTrustedUrl('https://etherscan.io.evil.com')).toBe(false);
    });

    test('matches the firefly.social regex host exactly', () => {
        expect(isTrustedUrl('https://firefly.social')).toBe(true);
    });

    test('matches a subdomain against the firefly.social regex', () => {
        expect(isTrustedUrl('https://app.firefly.social/post/123')).toBe(true);
    });

    test('does not match a lookalike host past the regex anchor', () => {
        expect(isTrustedUrl('https://firefly.social.evil.com')).toBe(false);
    });

    test('trusts a subdomain of x.com', () => {
        expect(isTrustedUrl('https://mobile.x.com/status/1')).toBe(true);
    });

    test('falls back to trusted when the URL cannot be parsed at all', () => {
        expect(isTrustedUrl('http bad url')).toBe(true);
    });
});
