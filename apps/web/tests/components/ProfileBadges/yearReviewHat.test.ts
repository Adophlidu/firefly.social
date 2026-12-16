import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { checkYearReviewHats } = vi.hoisted(() => ({ checkYearReviewHats: vi.fn() }));
vi.mock('#/providers/firefly/endpoint/checkYearReviewHats.js', () => ({
    YEAR_REVIEW_HAT_CHECK_MAX: 100,
    checkYearReviewHats,
}));

import { fetchYearReviewHat } from '#/batches/fetchYearReviewHat.js';
import { resolveYearReviewHatIdentity } from '#/components/ProfileBadges/definitions/yearReviewHat.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const LENS = '0xE529F6F85FDDA396FDF6C604CCC1D52432C0578C';
const SOLANA = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU';

function profileOf(source: Source, profileId: string) {
    return { source, profileId } as Profile;
}

describe('resolveYearReviewHatIdentity', () => {
    test('maps social profiles to their platform, lowercasing Lens addresses', () => {
        expect(
            resolveYearReviewHatIdentity({ type: 'profile', profile: profileOf(Source.Twitter, '44196397') }),
        ).toEqual({ platform: 'twitter', platform_id: '44196397' });
        expect(resolveYearReviewHatIdentity({ type: 'profile', profile: profileOf(Source.Farcaster, '3') })).toEqual({
            platform: 'farcaster',
            platform_id: '3',
        });
        expect(resolveYearReviewHatIdentity({ type: 'profile', profile: profileOf(Source.Lens, LENS) })).toEqual({
            platform: 'lens',
            platform_id: LENS.toLowerCase(),
        });
        expect(
            resolveYearReviewHatIdentity({ type: 'profile', profile: profileOf(Source.Bsky, 'did:plc:abc') }),
        ).toEqual({ platform: 'bsky', platform_id: 'did:plc:abc' });
    });

    test('maps Firefly accounts by uid and wallets by address, keeping Solana case', () => {
        expect(resolveYearReviewHatIdentity({ type: 'firefly', uid: '1703719365' })).toEqual({
            platform: 'account',
            platform_id: '1703719365',
        });
        expect(resolveYearReviewHatIdentity({ type: 'wallet', address: LENS })).toEqual({
            platform: 'wallet',
            platform_id: LENS.toLowerCase(),
        });
        expect(resolveYearReviewHatIdentity({ type: 'wallet', address: SOLANA })).toEqual({
            platform: 'wallet',
            platform_id: SOLANA,
        });
    });

    test('skips sources the endpoint does not know and ids it would reject', () => {
        expect(resolveYearReviewHatIdentity({ type: 'profile', profile: profileOf(Source.Wallet, LENS) })).toBeNull();
        expect(resolveYearReviewHatIdentity({ type: 'profile', profile: profileOf(Source.Twitter, '') })).toBeNull();
        expect(resolveYearReviewHatIdentity({ type: 'firefly', uid: '1'.repeat(257) })).toBeNull();
    });
});

describe('fetchYearReviewHat', () => {
    beforeEach(() => {
        checkYearReviewHats.mockReset();
    });

    test('batches concurrent lookups into one request and reads results in request order', async () => {
        checkYearReviewHats.mockImplementation(async (list: Array<{ platform: string; platform_id: string }>) =>
            list.map((x) => ({ ...x, worn: x.platform === 'account' })),
        );

        const results = await Promise.all([
            fetchYearReviewHat({ platform: 'account', platform_id: '1703719365' }),
            fetchYearReviewHat({ platform: 'twitter', platform_id: '44196397' }),
        ]);

        expect(results).toEqual([true, false]);
        expect(checkYearReviewHats).toHaveBeenCalledTimes(1);
    });

    test('treats a failed request as no hat', async () => {
        checkYearReviewHats.mockRejectedValue(new Error('boom'));

        expect(await fetchYearReviewHat({ platform: 'farcaster', platform_id: '3' })).toBe(false);
    });
});
