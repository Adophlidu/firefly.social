import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { handleRepostTwitter } from '#/components/hotpotBridgeHandlers.js';

const mocks = vi.hoisted(() => ({
    getProfileState: vi.fn(),
    openLoginModalWithGuard: vi.fn(),
    mirrorPost: vi.fn(),
}));

vi.mock('#/helpers/getProfileState.js', () => ({ getProfileState: mocks.getProfileState }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLoginModalWithGuard }));
vi.mock('#/providers/twitter/SocialMedia.js', () => ({ twitterSocialMediaProxy: { mirrorPost: mocks.mirrorPost } }));

describe('hotpot repost bridge', () => {
    const tweetId = '2081234567890123456';

    beforeEach(() => {
        vi.resetAllMocks();
        mocks.getProfileState.mockReturnValue({ currentProfile: { profileId: 'viewer' } });
        mocks.mirrorPost.mockResolvedValue(tweetId);
    });

    it('reposts exactly the requested post with the current X account', async () => {
        await expect(handleRepostTwitter({ tweetId })).resolves.toEqual({ reposted: true });
        expect(mocks.getProfileState).toHaveBeenCalledWith(Source.Twitter);
        expect(mocks.mirrorPost).toHaveBeenCalledExactlyOnceWith(tweetId);
    });

    it('requires X login before attempting a repost', async () => {
        mocks.getProfileState.mockReturnValue({ currentProfile: null });
        await expect(handleRepostTwitter({ tweetId })).resolves.toBeNull();
        expect(mocks.openLoginModalWithGuard).toHaveBeenCalledWith({ source: Source.Twitter });
        expect(mocks.mirrorPost).not.toHaveBeenCalled();
    });

    it.each(['', 'REPLACE_GIVEAWAY_TWEET_ID', '../another-route', '0', '123?other=456'])(
        'rejects an invalid post ID: %s',
        async (invalid) => {
            await expect(handleRepostTwitter({ tweetId: invalid })).rejects.toThrow('Invalid Twitter post ID');
            expect(mocks.mirrorPost).not.toHaveBeenCalled();
        },
    );

    it('propagates an API failure without reporting success and allows retry', async () => {
        mocks.mirrorPost.mockRejectedValueOnce(new Error('X rate limit'));
        await expect(handleRepostTwitter({ tweetId })).rejects.toThrow('X rate limit');
        await expect(handleRepostTwitter({ tweetId })).resolves.toEqual({ reposted: true });
    });

    it('always reposts on repeat requests, never toggles an existing repost off', async () => {
        await handleRepostTwitter({ tweetId });
        await expect(handleRepostTwitter({ tweetId })).resolves.toEqual({ reposted: true });
        expect(mocks.mirrorPost).toHaveBeenCalledTimes(2);
    });
});
