import { ClubType, SearchType, Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';

describe('resolveSearchUrl', () => {
    test('defaults to Posts search on X when no type/source is given', () => {
        expect(resolveSearchUrl('hello')).toBe('/search/x/posts?q=hello');
    });

    test('omits the source segment for source-less search types (e.g. profiles)', () => {
        expect(resolveSearchUrl('hello', SearchType.Profiles, Source.Lens)).toBe('/search/users?q=hello');
    });

    test('remaps the legacy Channels type onto Clubs, keyed by the source-specific club type', () => {
        expect(resolveSearchUrl('hello', SearchType.Channels, Source.Farcaster)).toBe(
            '/search/clubs/farcaster-channel?q=hello',
        );
    });

    test('honors an explicit clubType override', () => {
        expect(resolveSearchUrl('hello', SearchType.Clubs, Source.Twitter, ClubType.LensGroup)).toBe(
            '/search/clubs/lens-group?q=hello',
        );
    });

    test('defaults an unmapped source (Twitter) club search to the Farcaster channel type', () => {
        expect(resolveSearchUrl('hello', SearchType.Clubs, Source.Twitter)).toBe(
            '/search/clubs/farcaster-channel?q=hello',
        );
    });

    test('falls back article search onto Twitter (article search is unsupported per the TODO)', () => {
        expect(resolveSearchUrl('hello', SearchType.Posts, Source.Article)).toBe('/search/x/posts?q=hello');
    });

    test('includes events_status only for Prediction search with a resolved status', () => {
        expect(
            resolveSearchUrl('hello', SearchType.Prediction, Source.Twitter, undefined, { eventsStatus: 'resolved' }),
        ).toBe('/search/prediction?q=hello&events_status=resolved');
    });

    test('omits events_status for a non-resolved status', () => {
        expect(
            resolveSearchUrl('hello', SearchType.Prediction, Source.Twitter, undefined, { eventsStatus: 'active' }),
        ).toBe('/search/prediction?q=hello');
    });

    test('URL-encodes the query string', () => {
        expect(resolveSearchUrl('hello world', SearchType.Posts, Source.Twitter)).toBe('/search/x/posts?q=hello+world');
    });
});
