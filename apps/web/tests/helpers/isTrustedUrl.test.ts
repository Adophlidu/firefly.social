import { describe, expect, test } from 'vitest';

import { isTrustedUrl } from '#/helpers/isTrustedUrl.js';

describe('isTrustedUrl', () => {
    test('trusts non-string href objects (e.g. Next UrlObject)', () => {
        expect(isTrustedUrl({ pathname: '/profile/x/abc' })).toBe(true);
    });

    test('trusts relative paths', () => {
        expect(isTrustedUrl('/profile/x/abc')).toBe(true);
    });

    test('trusts mailto: and tel: links', () => {
        expect(isTrustedUrl('mailto:someone@example.com')).toBe(true);
        expect(isTrustedUrl('tel:+1234567890')).toBe(true);
        expect(isTrustedUrl('MAILTO:someone@example.com')).toBe(true);
    });

    test('trusts fragment and query-only hrefs', () => {
        expect(isTrustedUrl('#section')).toBe(true);
        expect(isTrustedUrl('?tab=posts')).toBe(true);
        expect(isTrustedUrl('')).toBe(true);
    });

    test('trusts scheme-less relative references', () => {
        expect(isTrustedUrl('profile/x/abc')).toBe(true);
        expect(isTrustedUrl('./profile')).toBe(true);
    });

    test('does not trust data:, blob: or javascript: hrefs', () => {
        expect(isTrustedUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
        expect(isTrustedUrl('blob:https://firefly.social/uuid')).toBe(false);
        expect(isTrustedUrl('javascript:alert(1)')).toBe(false);
        expect(isTrustedUrl('JavaScript:alert(1)')).toBe(false);
        expect(isTrustedUrl(' javascript:alert(1)')).toBe(false);
        expect(isTrustedUrl('java\tscript:alert(1)')).toBe(false);
        expect(isTrustedUrl('\njavascript:alert(1)')).toBe(false);
    });

    test('does not trust custom app schemes', () => {
        expect(isTrustedUrl('ethereum:0x0000000000000000000000000000000000000000')).toBe(false);
        expect(isTrustedUrl('firefly://open')).toBe(false);
        expect(isTrustedUrl('intent://scan/#Intent;scheme=zxing;end')).toBe(false);
    });

    test('checks the host of protocol-relative URLs', () => {
        expect(isTrustedUrl('//firefly.social/post/1')).toBe(true);
        expect(isTrustedUrl('//evil.com/post/1')).toBe(false);
    });

    test('treats backslash variants of protocol-relative URLs as external', () => {
        expect(isTrustedUrl('/\\evil.com/post/1')).toBe(false);
        expect(isTrustedUrl('\\\\evil.com/post/1')).toBe(false);
        expect(isTrustedUrl('\\/evil.com')).toBe(false);
        expect(isTrustedUrl('/\\firefly.social/post/1')).toBe(true);
    });

    test('does not trust an http URL with a userinfo lookalike host', () => {
        expect(isTrustedUrl('https://firefly.social@evil.com/')).toBe(false);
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

    test('does not trust an http URL that cannot be parsed', () => {
        expect(isTrustedUrl('http://exa mple.com')).toBe(false);
    });

    test('treats a scheme-less string with spaces as a relative reference', () => {
        expect(isTrustedUrl('http bad url')).toBe(true);
    });
});
