import { buildPolymarketEventShareUrl, buildPolymarketProfileShareUrl } from '@dimensiondev/utils/polymarketShareUrl';
import urlcat from 'urlcat';
import { describe, expect, it } from 'vitest';

/**
 * The shared builders live in @dimensiondev/utils, which does not depend on urlcat, so they encode
 * the path by hand. apps/web used `urlcat` before the move — this test freezes the equivalence of
 * the two encodings for every input the share links can carry (event slugs and proxy addresses),
 * including the characters urlcat escapes differently from a naive template string.
 *
 * This file only has meaning while apps/web still depends on urlcat: it is a differential test
 * against that implementation, so once urlcat is dropped from the app the comparison should be
 * replaced with literal expectations rather than deleted.
 */
const SLUGS = [
    'will-x-happen',
    'slug with spaces',
    'unicode-中文-🎉',
    'has?question',
    'has&ampersand',
    'has#hash',
    'has/slash',
    'a+b=c',
    '0xAbCdEf0123456789',
];

const BASE_URLS = ['https://firefly.social', 'https://preview-abc.vercel.app', 'https://firefly.social?x=1'];

describe('polymarket share url encoding matches urlcat', () => {
    it.each(BASE_URLS)('builds the same event link as urlcat for base %s', (baseUrl) => {
        for (const slug of SLUGS) {
            expect(buildPolymarketEventShareUrl(slug, { baseUrl })).toBe(
                urlcat(baseUrl, '/polymarket/event/:slug', { slug }),
            );
        }
    });

    it.each(BASE_URLS)('builds the same profile link as urlcat for base %s', (baseUrl) => {
        for (const address of SLUGS) {
            expect(buildPolymarketProfileShareUrl(address, { baseUrl })).toBe(
                urlcat(baseUrl, '/polymarket/profile/:address', { address }),
            );
        }
    });

    it('collapses a trailing slash in the base exactly like urlcat', () => {
        expect(buildPolymarketEventShareUrl('will-x-happen', { baseUrl: 'https://firefly.social/' })).toBe(
            urlcat('https://firefly.social/', '/polymarket/event/:slug', { slug: 'will-x-happen' }),
        );
    });

    /**
     * Deliberate relaxation, not an equivalence: urlcat rejects an empty path param
     * ("Path parameter slug cannot be an empty string."), the hand-written builder returns the URL
     * without throwing. Every apps/web call site guards with `if (!eventSlug) return null` before
     * building a link, so the throw was unreachable — and making the shared builder throw would
     * change apps/wallet's behaviour, which never threw.
     */
    it('returns a link for an empty slug where urlcat threw', () => {
        expect(() => urlcat('https://firefly.social', '/polymarket/event/:slug', { slug: '' })).toThrow(
            /cannot be an empty string/i,
        );
        expect(buildPolymarketEventShareUrl('', { baseUrl: 'https://firefly.social' })).toBe(
            'https://firefly.social/polymarket/event/',
        );
        expect(() => urlcat('https://firefly.social', '/polymarket/profile/:address', { address: '' })).toThrow(
            /cannot be an empty string/i,
        );
        expect(buildPolymarketProfileShareUrl('', { baseUrl: 'https://firefly.social' })).toBe(
            'https://firefly.social/polymarket/profile/',
        );
    });

    it('returns a link for a whitespace-only slug where urlcat threw', () => {
        // urlcat rejects any blank param — it trims before the empty check — so ' ' is the same
        // deliberate relaxation as '' above, and is likewise unreachable behind the call-site guard.
        expect(() => urlcat('https://firefly.social', '/polymarket/event/:slug', { slug: ' ' })).toThrow(
            /cannot be an empty string/i,
        );
        expect(buildPolymarketEventShareUrl(' ', { baseUrl: 'https://firefly.social' })).toBe(
            'https://firefly.social/polymarket/event/%20',
        );
    });

    it('appends the sharer uid outside the encoded path', () => {
        expect(
            buildPolymarketEventShareUrl('will-x-happen', { baseUrl: 'https://firefly.social', sharerUid: 'u 1' }),
        ).toBe('https://firefly.social/polymarket/event/will-x-happen?sid=u%201');
    });
});
