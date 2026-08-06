import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';

const {
    getAllRelatedProfilesWithDefault,
    getSocialProfileByHandlePageData,
    getPostsByProfileId,
    resolveSocialMediaProvider,
    buildProfileFeedInitialData,
} = vi.hoisted(() => ({
    getAllRelatedProfilesWithDefault: vi.fn(),
    getSocialProfileByHandlePageData: vi.fn(),
    getPostsByProfileId: vi.fn(),
    resolveSocialMediaProvider: vi.fn(),
    buildProfileFeedInitialData: vi.fn(),
}));

vi.mock('#/services/getAllRelatedProfilesWithDefault.js', () => ({ getAllRelatedProfilesWithDefault }));
vi.mock('#/providers/firefly/metadata/getSocialProfilePageData.js', () => ({ getSocialProfileByHandlePageData }));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({ resolveSocialMediaProvider }));
vi.mock('#/helpers/buildProfileFeedInitialData.js', () => ({ buildProfileFeedInitialData }));

const EMPTY_RELATED = {
    account: null,
    walletProfiles: [],
    solanaWalletProfiles: [],
    farcasterProfiles: [],
    lensProfilesV3: [],
    twitterProfiles: [],
    bskyProfiles: [],
};
const FEED_SENTINEL = { pages: [{ data: [{ postId: 'p1' }] }], pageParams: [''] };

describe('getProfilePageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        resolveSocialMediaProvider.mockReturnValue({ getPostsByProfileId });
        buildProfileFeedInitialData.mockReturnValue(FEED_SENTINEL);
        getPostsByProfileId.mockResolvedValue({ data: [{ postId: 'p1' }] });
    });

    it('prefetches the feed concurrently with the wallet chain, not after it', async () => {
        // Hold the wallet chain pending. If the feed were serialized behind it, the timeline fetch
        // could not fire until we resolve this promise.
        let resolveWallets!: (value: unknown) => void;
        getAllRelatedProfilesWithDefault.mockReturnValue(
            new Promise((resolve) => {
                resolveWallets = resolve;
            }),
        );
        getSocialProfileByHandlePageData.mockResolvedValue({ source: Source.Farcaster, profileId: '123' });

        const pending = getProfilePageData(Source.Farcaster, 'wp744296');

        // The timeline fetch fires while the wallet chain is still pending → the two run in parallel.
        await vi.waitFor(() => expect(getPostsByProfileId).toHaveBeenCalledTimes(1));

        resolveWallets(EMPTY_RELATED);
        const result = await pending;

        expect(result?.socialProfile).toMatchObject({ source: Source.Farcaster, profileId: '123' });
        expect(result?.initialFeedPage).toBe(FEED_SENTINEL);
        expect(result?.accountSuspended).toBe(false);
    });

    it('skips the feed for a Twitter profile', async () => {
        getAllRelatedProfilesWithDefault.mockResolvedValue(EMPTY_RELATED);
        getSocialProfileByHandlePageData.mockResolvedValue({ source: Source.Twitter, profileId: 't1' });

        const result = await getProfilePageData(Source.Twitter, 'jack');

        expect(getPostsByProfileId).not.toHaveBeenCalled();
        expect(result?.initialFeedPage).toBeUndefined();
    });

    it('flags accountSuspended and skips the feed when the handle lookup suspends', async () => {
        getAllRelatedProfilesWithDefault.mockResolvedValue(EMPTY_RELATED);
        const { AccountSuspendedError } = await import('#/constants/error.js');
        getSocialProfileByHandlePageData.mockRejectedValue(new AccountSuspendedError('banned-fc', Source.Farcaster));

        const result = await getProfilePageData(Source.Farcaster, 'banned-fc');

        expect(result?.accountSuspended).toBe(true);
        expect(result?.socialProfile).toBeNull();
        expect(getPostsByProfileId).not.toHaveBeenCalled();
    });
});
