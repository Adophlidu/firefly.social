import { AsyncStatus, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { handleIsTwitterLoggedIn, handleRepostTwitter } from '#/components/hotpotBridgeHandlers.js';

const mocks = vi.hoisted(() => ({
    getProfileState: vi.fn(),
    openLoginModalWithGuard: vi.fn(),
    openAndWaitForCloseConfirmModal: vi.fn(),
    mirrorPost: vi.fn(),
    twitterStore: {
        hydrated: true,
        status: 'idle' as string,
        listeners: new Set<() => void>(),
    },
}));

vi.mock('#/helpers/getProfileState.js', () => ({ getProfileState: mocks.getProfileState }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLoginModalWithGuard }));
vi.mock('#/controllers/openConfirmModal.js', () => ({
    openAndWaitForCloseConfirmModal: mocks.openAndWaitForCloseConfirmModal,
}));
vi.mock('#/store/useProfileStore/useTwitterProfileStore.js', () => ({
    useTwitterProfileStore: {
        persist: { hasHydrated: () => mocks.twitterStore.hydrated },
        getState: () => ({ status: mocks.twitterStore.status }),
        subscribe: (listener: () => void) => {
            mocks.twitterStore.listeners.add(listener);
            return () => mocks.twitterStore.listeners.delete(listener);
        },
    },
}));
vi.mock('#/providers/twitter/SocialMedia.js', () => ({ twitterSocialMediaProxy: { mirrorPost: mocks.mirrorPost } }));

describe('hotpot repost bridge', () => {
    const tweetId = '2081234567890123456';

    beforeEach(() => {
        vi.resetAllMocks();
        mocks.getProfileState.mockReturnValue({ currentProfile: { profileId: 'viewer' } });
        mocks.openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        mocks.mirrorPost.mockResolvedValue(tweetId);
    });

    it('reposts exactly the requested post with the current X account', async () => {
        await expect(handleRepostTwitter({ tweetId })).resolves.toEqual({ reposted: true });
        expect(mocks.getProfileState).toHaveBeenCalledWith(Source.Twitter);
        expect(mocks.openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1);
        expect(mocks.mirrorPost).toHaveBeenCalledExactlyOnceWith(tweetId);
    });

    it('requires X login before attempting a repost', async () => {
        mocks.getProfileState.mockReturnValue({ currentProfile: null });
        await expect(handleRepostTwitter({ tweetId })).resolves.toBeNull();
        expect(mocks.openLoginModalWithGuard).toHaveBeenCalledWith({ source: Source.Twitter });
        expect(mocks.openAndWaitForCloseConfirmModal).not.toHaveBeenCalled();
        expect(mocks.mirrorPost).not.toHaveBeenCalled();
    });

    it('does not repost when the user declines confirmation', async () => {
        mocks.openAndWaitForCloseConfirmModal.mockResolvedValue(false);
        await expect(handleRepostTwitter({ tweetId })).resolves.toBeNull();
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

describe('hotpot X login probe bridge', () => {
    function settleTwitterStore(currentProfile: unknown) {
        mocks.twitterStore.status = AsyncStatus.Idle;
        mocks.getProfileState.mockReturnValue({ currentProfile });
        for (const listener of mocks.twitterStore.listeners) listener();
    }

    beforeEach(() => {
        vi.resetAllMocks();
        mocks.twitterStore.hydrated = true;
        mocks.twitterStore.status = AsyncStatus.Idle;
        mocks.twitterStore.listeners.clear();
    });

    it('answers from the current X profile once the store is ready', async () => {
        mocks.getProfileState.mockReturnValue({ currentProfile: { profileId: 'viewer' } });
        await expect(handleIsTwitterLoggedIn()).resolves.toEqual({ loggedIn: true });

        mocks.getProfileState.mockReturnValue({ currentProfile: null });
        await expect(handleIsTwitterLoggedIn()).resolves.toEqual({ loggedIn: false });
    });

    it('does not trust the stale persisted profile while the saved session is being verified', async () => {
        mocks.twitterStore.status = AsyncStatus.Pending;
        mocks.getProfileState.mockReturnValue({ currentProfile: { profileId: 'stale' } });

        const answer = handleIsTwitterLoggedIn();
        // The expired session is cleared once verification finishes.
        settleTwitterStore(null);

        await expect(answer).resolves.toEqual({ loggedIn: false });
        expect(mocks.twitterStore.listeners.size).toBe(0);
    });

    it('waits for the store to rehydrate', async () => {
        mocks.twitterStore.hydrated = false;
        mocks.twitterStore.status = AsyncStatus.Pending;

        const answer = handleIsTwitterLoggedIn();
        mocks.twitterStore.hydrated = true;
        settleTwitterStore({ profileId: 'viewer' });

        await expect(answer).resolves.toEqual({ loggedIn: true });
    });

    it('stays pending, without a timer, until the store settles', async () => {
        mocks.twitterStore.status = AsyncStatus.Pending;

        let answered = false;
        const answer = handleIsTwitterLoggedIn().then((result) => {
            answered = true;
            return result;
        });
        await Promise.resolve();
        expect(answered).toBe(false);

        settleTwitterStore(null);
        await expect(answer).resolves.toEqual({ loggedIn: false });
    });
});
