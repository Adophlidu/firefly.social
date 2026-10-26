import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';

const { cacheLife, getAllRelatedProfilesWithDefault, getSocialProfileResultByHandle } = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    getAllRelatedProfilesWithDefault: vi.fn(),
    getSocialProfileResultByHandle: vi.fn(),
}));

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/services/getAllRelatedProfilesWithDefault.js', () => ({ getAllRelatedProfilesWithDefault }));
vi.mock('#/providers/firefly/metadata/getSocialProfilePageData.js', () => ({ getSocialProfileResultByHandle }));

const EMPTY_RELATED = {
    account: null,
    walletProfiles: [],
    solanaWalletProfiles: [],
    farcasterProfiles: [],
    lensProfilesV3: [],
    twitterProfiles: [],
    bskyProfiles: [],
};

describe('getProfilePageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getAllRelatedProfilesWithDefault.mockResolvedValue(EMPTY_RELATED);
    });

    it('loads public profile and related account data concurrently', async () => {
        let resolveRelatedProfiles!: (value: unknown) => void;
        getAllRelatedProfilesWithDefault.mockReturnValue(
            new Promise((resolve) => {
                resolveRelatedProfiles = resolve;
            }),
        );
        getSocialProfileResultByHandle.mockResolvedValue({
            kind: 'active',
            profile: { source: Source.Bsky, profileId: 'did:plc:test' },
        });

        const pending = getProfilePageData(Source.Bsky, 'alice.bsky.social');
        await vi.waitFor(() => expect(getSocialProfileResultByHandle).toHaveBeenCalledTimes(1));

        resolveRelatedProfiles(EMPTY_RELATED);
        const result = await pending;

        expect(result.socialProfile).toMatchObject({ source: Source.Bsky, profileId: 'did:plc:test' });
        expect(result.accountSuspended).toBe(false);
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 300 });
    });

    it('does not put a login-required profile into the shared cache entry', async () => {
        const result = await getProfilePageData(Source.Twitter, 'jack', false);

        expect(getSocialProfileResultByHandle).not.toHaveBeenCalled();
        expect(result.socialProfile).toBeNull();
        expect(result.accountSuspended).toBe(false);
    });

    it('maps a suspended result from the cached social fetch', async () => {
        getSocialProfileResultByHandle.mockResolvedValue({ kind: 'suspended' });

        const result = await getProfilePageData(Source.Farcaster, 'banned-profile');

        expect(result.accountSuspended).toBe(true);
        expect(result.socialProfile).toBeNull();
    });

    it('flags a missing account so the layout can render a 404', async () => {
        getSocialProfileResultByHandle.mockResolvedValue({ kind: 'not-found' });

        const result = await getProfilePageData(Source.Lens, 'missing');

        expect(result.accountNotFound).toBe(true);
        expect(result.socialProfile).toBeNull();
    });

    it('propagates a transient profile error instead of swallowing it', async () => {
        getSocialProfileResultByHandle.mockRejectedValue(new Error('upstream unavailable'));

        await expect(getProfilePageData(Source.Bsky, 'alice.bsky.social')).rejects.toThrow('upstream unavailable');
    });
});
