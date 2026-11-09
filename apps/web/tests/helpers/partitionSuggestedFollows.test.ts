import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { partitionSuggestedFollows } from '#/helpers/partitionSuggestedFollows.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

function profileOf(source: Source, profileId: string, following = false): Profile {
    return {
        source,
        profileId,
        viewerContext: { following },
    } as Profile;
}

describe('partitionSuggestedFollows', () => {
    it('follows only profiles on a source the viewer has an account on', () => {
        const result = partitionSuggestedFollows(
            [profileOf(Source.Bsky, 'a'), profileOf(Source.Lens, 'b'), profileOf(Source.Farcaster, 'c')],
            new Set([Source.Bsky]),
        );

        expect(result.toFollow.map((x) => x.profileId)).toEqual(['a']);
        expect(result.needsBinding.map((x) => x.profileId)).toEqual(['b', 'c']);
        expect(result.following).toEqual([]);
    });

    it('keeps already-followed profiles out of Follow all', () => {
        const result = partitionSuggestedFollows(
            [profileOf(Source.Bsky, 'a', true), profileOf(Source.Bsky, 'b')],
            new Set([Source.Bsky]),
        );

        expect(result.toFollow.map((x) => x.profileId)).toEqual(['b']);
        expect(result.following.map((x) => x.profileId)).toEqual(['a']);
    });

    it('sends everything to needsBinding for an account without social sessions', () => {
        const result = partitionSuggestedFollows(
            [profileOf(Source.Bsky, 'a'), profileOf(Source.Farcaster, 'b', true)],
            new Set(),
        );

        expect(result.toFollow).toEqual([]);
        // "following" wins so the badge can still render Following
        expect(result.following.map((x) => x.profileId)).toEqual(['b']);
        expect(result.needsBinding.map((x) => x.profileId)).toEqual(['a']);
    });
});
