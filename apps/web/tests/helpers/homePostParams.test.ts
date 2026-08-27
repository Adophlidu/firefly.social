import { Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    normalizeHomeFollowingPostSourceSearchParams,
    normalizeHomePostSourceSearchParams,
    parseHomePostSources,
    setHomePostSources,
} from '#/helpers/homeFeedParams.js';

describe('home post source params', () => {
    test.each([
        { expected: [Source.Farcaster, Source.Lens, Source.Bsky], value: undefined },
        { expected: [Source.Farcaster], value: 'farcaster' },
        { expected: [Source.Farcaster, Source.Bsky], value: ['bsky', 'farcaster', 'bsky', 'invalid'] },
        { expected: [Source.Farcaster, Source.Lens, Source.Bsky], value: ['farcaster', 'lens', 'bsky'] },
        { expected: [Source.Farcaster, Source.Lens, Source.Bsky], value: ['invalid'] },
    ])('parses $value into a fixed-order effective source set', ({ expected, value }) => {
        expect(parseHomePostSources(value).values).toEqual(expected);
    });

    test('canonicalizes duplicates, invalid values, and order while preserving unrelated params', () => {
        const input = new URLSearchParams('campaign=summer&source=bsky&source=invalid&source=farcaster&source=bsky');
        const result = normalizeHomePostSourceSearchParams(input);

        expect(result.isCanonical).toBe(false);
        expect(result.selectedValues).toEqual([Source.Farcaster, Source.Bsky]);
        expect(result.searchParams.toString()).toBe('campaign=summer&source=farcaster&source=bsky');
    });

    test('collapses an explicit full selection to no source params', () => {
        const input = new URLSearchParams('campaign=summer');
        const result = setHomePostSources(input, [Source.Bsky, Source.Farcaster, Source.Lens]);

        expect(result.toString()).toBe('campaign=summer');
    });

    test('canonicalizes Following sources against the current account capability', () => {
        const availableSources = [Source.Farcaster, Source.Lens, Source.Bsky] as const;
        const unavailableTwitter = normalizeHomeFollowingPostSourceSearchParams(
            new URLSearchParams('campaign=summer&source=twitter'),
            availableSources,
        );

        expect(unavailableTwitter.values).toEqual(availableSources);
        expect(unavailableTwitter.selectedValues).toEqual([]);
        expect(unavailableTwitter.searchParams.toString()).toBe('campaign=summer');

        const explicitAll = normalizeHomeFollowingPostSourceSearchParams(
            new URLSearchParams('source=farcaster&source=lens&source=bsky'),
            availableSources,
        );
        expect(explicitAll.selectedValues).toEqual([]);
        expect(explicitAll.searchParams.toString()).toBe('');
    });
});
