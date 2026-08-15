import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';

const { cacheLife, getAllRelatedProfilesWithDefault, getSocialProfileByHandlePageData } = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    getAllRelatedProfilesWithDefault: vi.fn(),
    getSocialProfileByHandlePageData: vi.fn(),
}));

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/services/getAllRelatedProfilesWithDefault.js', () => ({ getAllRelatedProfilesWithDefault }));
vi.mock('#/providers/firefly/metadata/getSocialProfilePageData.js', () => ({ getSocialProfileByHandlePageData }));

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
        getSocialProfileByHandlePageData.mockResolvedValue({ source: Source.Bsky, profileId: 'did:plc:test' });

        const pending = getProfilePageData(Source.Bsky, 'alice.bsky.social');
        await vi.waitFor(() => expect(getSocialProfileByHandlePageData).toHaveBeenCalledTimes(1));

        resolveRelatedProfiles(EMPTY_RELATED);
        const result = await pending;

        expect(result.socialProfile).toMatchObject({ source: Source.Bsky, profileId: 'did:plc:test' });
        expect(result.accountSuspended).toBe(false);
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 300 });
    });

    it('does not put a login-required profile into the shared cache entry', async () => {
        const result = await getProfilePageData(Source.Twitter, 'jack', false);

        expect(getSocialProfileByHandlePageData).not.toHaveBeenCalled();
        expect(result.socialProfile).toBeNull();
        expect(result.accountSuspended).toBe(false);
    });

    it('returns an explicit suspended state with a shorter lifetime', async () => {
        const { AccountSuspendedError } = await import('#/constants/error.js');
        getSocialProfileByHandlePageData.mockRejectedValue(
            new AccountSuspendedError('banned-profile', Source.Farcaster),
        );

        const result = await getProfilePageData(Source.Farcaster, 'banned-profile');

        expect(result.accountSuspended).toBe(true);
        expect(result.socialProfile).toBeNull();
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60 });
    });

    it('does not convert a transient profile error into a cached absence', async () => {
        getSocialProfileByHandlePageData.mockRejectedValue(new Error('upstream unavailable'));

        await expect(getProfilePageData(Source.Bsky, 'alice.bsky.social')).rejects.toThrow('upstream unavailable');
        expect(cacheLife).not.toHaveBeenCalled();
    });
});
