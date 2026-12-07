import { describe, expect, it } from 'vitest';

import { normalizeActivityUrl, resolveActivityHref, resolveActivityIframeSrc } from '#/helpers/normalizeActivityUrl.js';

describe('normalizeActivityUrl', () => {
    it('rewrites canary/staging/beta hosts to site-relative paths', () => {
        expect(normalizeActivityUrl('https://canary.firefly.social/event/fifa')).toBe('/event/fifa');
        expect(normalizeActivityUrl('https://staging.firefly.social/prophet-iframe')).toBe('/prophet-iframe');
        expect(normalizeActivityUrl('https://beta.firefly.social/event/x?foo=bar')).toBe('/event/x?foo=bar');
    });

    it('collapses duplicate slashes after the host', () => {
        expect(normalizeActivityUrl('https://staging.firefly.social//event/x')).toBe('/event/x');
    });

    it('leaves already-relative urls untouched', () => {
        expect(normalizeActivityUrl('/event/x')).toBe('/event/x');
    });

    it('leaves production and external hosts untouched for the caller to vet', () => {
        expect(normalizeActivityUrl('https://firefly.social/event/x')).toBe('https://firefly.social/event/x');
        expect(normalizeActivityUrl('https://example.com/event/x')).toBe('https://example.com/event/x');
    });

    it('does not rewrite hosts that merely end with firefly.social', () => {
        expect(normalizeActivityUrl('https://notstaging.firefly.social/event/x')).toBe(
            'https://notstaging.firefly.social/event/x',
        );
    });
});

describe('resolveActivityIframeSrc', () => {
    it('prefers the dedicated iframe field over the url', () => {
        expect(
            resolveActivityIframeSrc({
                name: 'testevent',
                iframe: '/dota-iframe',
                url: 'https://staging.firefly.social/event/prediction-campaign-4',
            }),
        ).toBe('/dota-iframe');
    });

    it('falls back to url when iframe is unset (missing or empty string)', () => {
        expect(
            resolveActivityIframeSrc({
                name: 'mystery_box',
                iframe: '',
                url: 'https://staging.firefly.social/mystery-box-iframe',
            }),
        ).toBe('/mystery-box-iframe');
        expect(resolveActivityIframeSrc({ name: 'x', url: '/some-campaign?foo=bar' })).toBe('/some-campaign?foo=bar');
    });

    it('resolves a banner-style payload carrying only the iframe path', () => {
        expect(resolveActivityIframeSrc({ iframe: '/dota-iframe' })).toBe('/dota-iframe');
    });

    it('accepts a production-host iframe field', () => {
        expect(
            resolveActivityIframeSrc({ name: 'demo', iframe: 'https://firefly.social/campaigns-iframe/demo?foo=bar' }),
        ).toBe('/campaigns-iframe/demo?foo=bar');
        expect(resolveActivityIframeSrc({ name: 'demo', iframe: 'https://firefly.social/event/demo' })).toBeNull();
        expect(resolveActivityIframeSrc({ iframe: 'https://firefly.social.evil.example/x' })).toBeNull();
    });

    it('refuses a src pointing back at the activity page (would recurse)', () => {
        expect(resolveActivityIframeSrc({ name: 'fifa', iframe: '/event/fifa' })).toBeNull();
        expect(resolveActivityIframeSrc({ name: 'haidilao', url: '/event/haidilao?agent=firefly_app' })).toBeNull();
    });

    it('refuses protocol-relative and scheme-like paths', () => {
        expect(resolveActivityIframeSrc({ iframe: '//evil.example/path' })).toBeNull();
        expect(resolveActivityIframeSrc({ iframe: '/\\evil.example' })).toBeNull();
        expect(resolveActivityIframeSrc({ url: 'javascript:alert(1)' })).toBeNull();
    });

    it('refuses absolute/external urls (never embed other origins)', () => {
        // A prod-host `url` stays absolute (only canary/staging/beta normalize), so it is not embedded either.
        expect(
            resolveActivityIframeSrc({ name: 'haidilao', url: 'https://firefly.social/event/haidilao?agent=x' }),
        ).toBeNull();
        expect(resolveActivityIframeSrc({ name: 'cz', url: 'https://cz.firefly.social/' })).toBeNull();
        expect(resolveActivityIframeSrc({ iframe: 'https://example.com/x' })).toBeNull();
    });
});

describe('resolveActivityHref', () => {
    it('routes embeddable same-origin urls to the activity event page', () => {
        expect(resolveActivityHref({ name: 'cs2', url: '/activity/cs2', iframe: '' })).toBe('/event/cs2');
        expect(resolveActivityHref({ name: 'fifa', iframe: '/prophet-iframe' })).toBe('/event/fifa');
    });

    it('keeps an external url and drops the agent param', () => {
        expect(resolveActivityHref({ name: 'x', url: 'https://example.com/p?agent=firefly_app' })).toBe(
            'https://example.com/p',
        );
    });

    it('falls back to the event page when nothing is configured', () => {
        expect(resolveActivityHref({ name: 'x', url: '', iframe: null })).toBe('/event/x');
        expect(resolveActivityHref({ name: 'x', url: '/event/x?agent=firefly_app' })).toBe('/event/x');
    });
});
