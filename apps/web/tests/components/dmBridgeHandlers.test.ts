import { AttachmentType, Source, STATUS } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { FireflyProfile } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const {
    enqueueWarningMessage,
    envState,
    formatFireflyProfilesFromWalletProfiles,
    getAllPlatformProfileByIdentity,
    getAllPlatformProfileFromFirefly,
    lensProvider,
    openAndWaitForCloseConfirmModal,
    openAndWaitForCloseTipsModal,
    openLoginModalWithGuard,
    openPreviewMediaModal,
    queryMutedProfile,
    refreshActiveLensSession,
    storeState,
} = vi.hoisted(() => ({
    enqueueWarningMessage: vi.fn(),
    envState: { NEXT_PUBLIC_TIPS: 'enabled' },
    formatFireflyProfilesFromWalletProfiles: vi.fn(),
    getAllPlatformProfileByIdentity: vi.fn(),
    getAllPlatformProfileFromFirefly: vi.fn(),
    // Stands in for the Lens provider `resolveSocialMediaProvider` hands back; the handlers reach
    // the very same methods `useToggleFollow` / `useToggleMutedProfile` call.
    lensProvider: {
        follow: vi.fn(),
        unfollow: vi.fn(),
        isFollowedByMe: vi.fn(),
        muteProfile: vi.fn(),
        unmuteProfile: vi.fn(),
    },
    openAndWaitForCloseConfirmModal: vi.fn(),
    openAndWaitForCloseTipsModal: vi.fn(),
    openLoginModalWithGuard: vi.fn(),
    openPreviewMediaModal: vi.fn(),
    queryMutedProfile: vi.fn(),
    refreshActiveLensSession: vi.fn(),
    storeState: {
        lensProfile: null as Profile | null,
        fireflySession: null as unknown,
    },
}));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState } }));
vi.mock('#/configs/queryClient.js', () => ({
    // The handlers only use fetchQuery to share the hooks' cache; run the query function directly.
    queryClient: { fetchQuery: ({ queryFn }: { queryFn: () => unknown }) => Promise.resolve(queryFn()) },
}));
vi.mock('#/batches/queryMutedProfiles.js', () => ({ queryMutedProfile }));
vi.mock('#/controllers/openConfirmModal.js', () => ({ openAndWaitForCloseConfirmModal }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard }));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({ resolveSocialMediaProvider: () => lensProvider }));
vi.mock('#/controllers/openPreviewMediaModal.js', () => ({ openPreviewMediaModal }));
vi.mock('#/controllers/openTipsModal.js', () => ({ openAndWaitForCloseTipsModal }));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueWarningMessage }));
vi.mock('#/helpers/formatFireflyProfilesFromWalletProfiles.js', () => ({
    formatFireflyProfilesFromWalletProfiles,
}));
vi.mock('#/libs/Logger.js', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));
vi.mock('#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js', () => ({
    getAllPlatformProfileByIdentity,
}));
vi.mock('#/providers/firefly/endpoint/getAllPlatformProfileFromFirefly.js', () => ({
    getAllPlatformProfileFromFirefly,
}));
vi.mock('#/providers/orb/chat/client.js', () => ({ refreshActiveLensSession }));
vi.mock('#/store/useProfileStore/useBskyProfileStore.js', () => ({
    useBskyProfileStore: { getState: () => ({ currentProfile: null }) },
}));
vi.mock('#/store/useProfileStore/useFarcasterProfileStore.js', () => ({
    useFarcasterProfileStore: { getState: () => ({ currentProfile: null }) },
}));
vi.mock('#/store/useProfileStore/useTwitterProfileStore.js', () => ({
    useTwitterProfileStore: { getState: () => ({ currentProfile: null }) },
}));
vi.mock('#/store/useProfileStore/useLensProfileStore.js', () => ({
    useLensProfileStore: { getState: () => ({ currentProfile: storeState.lensProfile }) },
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => ({ currentProfileSession: storeState.fireflySession }) },
}));

import {
    handleDmGetProfileRelation,
    handleDmOpenPreviewMedia,
    handleDmRefreshLensSession,
    handleDmRequestTip,
    handleDmToggleFollow,
    handleDmToggleMute,
} from '#/components/dmBridgeHandlers.js';

const PEER_ADDRESS = '0x1111111111111111111111111111111111111111';

const lensProfile = {
    profileId: '0x01',
    source: Source.Lens,
    handle: 'alice',
    displayName: 'Alice',
} as unknown as Profile;

function walletProfile(id: string): FireflyProfile {
    return {
        identity: { source: Source.Wallet, id },
        handle: id,
        displayName: id,
        __origin__: null,
    };
}

/** The peer as the DM app names it: a Lens identity plus the handle for the host's own copy. */
function peerParams() {
    return { identity: { source: Source.Lens as string, id: PEER_ADDRESS }, handle: 'bob' };
}

let closeTipsModal: (() => void) | undefined;

/** Emulates the tips modal: `closeOnSuccess` closes it *before* the success callback runs. */
function resolveTipsModal(result?: { amount: string; hash: string; token: object }) {
    const props = openAndWaitForCloseTipsModal.mock.lastCall?.[0] as {
        onSuccess: (result: unknown) => void;
    };
    closeTipsModal?.();
    if (result) props.onSuccess({ ...result, recipient: {} });
}

beforeEach(() => {
    vi.clearAllMocks();
    envState.NEXT_PUBLIC_TIPS = STATUS.Enabled;
    storeState.lensProfile = lensProfile;
    storeState.fireflySession = { profileId: 'firefly-1' };
    getAllPlatformProfileByIdentity.mockResolvedValue([]);
    getAllPlatformProfileFromFirefly.mockResolvedValue({ account: { displayName: 'Bob' } });
    formatFireflyProfilesFromWalletProfiles.mockReturnValue([walletProfile(PEER_ADDRESS)]);
    openAndWaitForCloseTipsModal.mockImplementation(
        () =>
            new Promise<void>((resolve) => {
                closeTipsModal = resolve;
            }),
    );
    openAndWaitForCloseConfirmModal.mockResolvedValue(true);
    lensProvider.isFollowedByMe.mockResolvedValue(false);
    lensProvider.follow.mockResolvedValue(true);
    lensProvider.unfollow.mockResolvedValue(true);
    lensProvider.muteProfile.mockResolvedValue(true);
    lensProvider.unmuteProfile.mockResolvedValue(true);
    queryMutedProfile.mockResolvedValue(false);
});

describe('handleDmRefreshLensSession', () => {
    test('hands back the renewed token', async () => {
        refreshActiveLensSession.mockResolvedValue('fresh-token');

        await expect(handleDmRefreshLensSession({ account: PEER_ADDRESS })).resolves.toEqual({ token: 'fresh-token' });
        expect(refreshActiveLensSession).toHaveBeenCalledWith(PEER_ADDRESS);
    });

    test('reports null when the session cannot be renewed', async () => {
        refreshActiveLensSession.mockResolvedValue(null);

        await expect(handleDmRefreshLensSession({ account: PEER_ADDRESS })).resolves.toEqual({ token: null });
    });
});

describe('handleDmOpenPreviewMedia', () => {
    test('maps the bridge media onto the host attachment type', () => {
        handleDmOpenPreviewMedia({
            index: 1,
            source: Source.Lens,
            medias: [
                { type: 'Image', uri: 'https://example.com/a.png', width: 100, height: 200 },
                { type: 'Video', uri: 'https://example.com/b.mp4', coverUri: 'https://example.com/b.png' },
            ],
        });

        expect(openPreviewMediaModal).toHaveBeenCalledWith({
            index: 1,
            source: Source.Lens,
            medias: [
                {
                    type: AttachmentType.Image,
                    uri: 'https://example.com/a.png',
                    coverUri: undefined,
                    width: 100,
                    height: 200,
                },
                {
                    type: AttachmentType.Video,
                    uri: 'https://example.com/b.mp4',
                    coverUri: 'https://example.com/b.png',
                    width: undefined,
                    height: undefined,
                },
            ],
        });
    });

    test('refuses a source the host does not know', () => {
        handleDmOpenPreviewMedia({ index: 0, source: 'Nonsense', medias: [] });

        expect(openPreviewMediaModal).not.toHaveBeenCalled();
    });
});

describe('handleDmRequestTip', () => {
    test('declines when tips are disabled', async () => {
        envState.NEXT_PUBLIC_TIPS = STATUS.Disabled;

        await expect(handleDmRequestTip(peerParams())).resolves.toEqual({
            ineligible: true,
            reason: 'tips-disabled',
        });
        expect(openAndWaitForCloseTipsModal).not.toHaveBeenCalled();
    });

    test('declines a tip to one of the user’s own linked profiles', async () => {
        // The peer is identified by wallet address, so the match comes from a linked wallet profile
        // rather than from the signed-in Lens profile. The DM app cannot see that set, so the
        // refusal has to be distinguishable from a dismissed modal.
        getAllPlatformProfileByIdentity.mockResolvedValue([walletProfile(PEER_ADDRESS)]);

        await expect(handleDmRequestTip(peerParams())).resolves.toEqual({ ineligible: true, reason: 'self-tip' });
        expect(openAndWaitForCloseTipsModal).not.toHaveBeenCalled();
    });

    test('asks for a Firefly login instead of opening the modal', async () => {
        storeState.fireflySession = null;

        await expect(handleDmRequestTip(peerParams())).resolves.toBeNull();
        expect(openLoginModalWithGuard).toHaveBeenCalled();
        expect(openAndWaitForCloseTipsModal).not.toHaveBeenCalled();
    });

    test('warns and declines when the peer has no wallet', async () => {
        formatFireflyProfilesFromWalletProfiles.mockReturnValue([
            { ...walletProfile(PEER_ADDRESS), identity: { source: Source.Lens, id: 'bob' } },
        ]);

        await expect(handleDmRequestTip(peerParams())).resolves.toEqual({ ineligible: true, reason: 'no-wallet' });
        expect(enqueueWarningMessage).toHaveBeenCalled();
        expect(openAndWaitForCloseTipsModal).not.toHaveBeenCalled();
    });

    test('reports the confirmed tip back to the DM app', async () => {
        const pending = handleDmRequestTip(peerParams());
        await vi.waitFor(() => expect(openAndWaitForCloseTipsModal).toHaveBeenCalled());

        expect(openAndWaitForCloseTipsModal.mock.lastCall?.[0]).toMatchObject({
            identity: { source: Source.Lens, id: PEER_ADDRESS },
            handle: 'bob',
            closeOnSuccess: true,
        });

        resolveTipsModal({ amount: '1.5', hash: '0xhash', token: { id: 'eth', symbol: 'ETH', chainId: 1 } });

        await expect(pending).resolves.toEqual({
            amount: '1.5',
            hash: '0xhash',
            token: { id: 'eth', symbol: 'ETH', chainId: 1 },
        });
    });

    test('answers null when the user dismisses the modal', async () => {
        const pending = handleDmRequestTip(peerParams());
        await vi.waitFor(() => expect(openAndWaitForCloseTipsModal).toHaveBeenCalled());

        resolveTipsModal();

        await expect(pending).resolves.toBeNull();
    });

    test('surfaces a failure to look the peer up', async () => {
        const error = new Error('network down');
        getAllPlatformProfileFromFirefly.mockRejectedValue(error);

        // The DM app turns the rejection into its own snackbar, so the host must not toast too.
        await expect(handleDmRequestTip(peerParams())).rejects.toThrow(error);
        expect(enqueueWarningMessage).not.toHaveBeenCalled();
    });
});

describe('handleDmGetProfileRelation', () => {
    test('reports how the signed-in account relates to the peer', async () => {
        lensProvider.isFollowedByMe.mockResolvedValue(true);
        queryMutedProfile.mockResolvedValue(true);

        await expect(handleDmGetProfileRelation(peerParams())).resolves.toEqual({ following: true, muted: true });
        expect(lensProvider.isFollowedByMe).toHaveBeenCalledWith(PEER_ADDRESS);
        expect(queryMutedProfile).toHaveBeenCalledWith(Source.Lens, PEER_ADDRESS);
    });

    test('answers null when nobody is signed in — there is no "me" to relate the peer to', async () => {
        storeState.lensProfile = null;

        await expect(handleDmGetProfileRelation(peerParams())).resolves.toBeNull();
        expect(lensProvider.isFollowedByMe).not.toHaveBeenCalled();
        // Never a login prompt: the DM app only asked a question, it did not act.
        expect(openLoginModalWithGuard).not.toHaveBeenCalled();
    });

    test('answers null rather than rejecting when the lookup fails', async () => {
        lensProvider.isFollowedByMe.mockRejectedValue(new Error('lens down'));

        await expect(handleDmGetProfileRelation(peerParams())).resolves.toBeNull();
    });

    test('refuses a source the host does not know', async () => {
        await expect(
            handleDmGetProfileRelation({ identity: { source: 'Nonsense', id: '1' }, handle: null }),
        ).resolves.toBeNull();
        expect(lensProvider.isFollowedByMe).not.toHaveBeenCalled();
    });

    test('refuses a non-social source, which has no follow or mute to report', async () => {
        await expect(
            handleDmGetProfileRelation({ identity: { source: Source.Wallet, id: '1' }, handle: null }),
        ).resolves.toBeNull();
        expect(lensProvider.isFollowedByMe).not.toHaveBeenCalled();
    });
});

describe('handleDmToggleFollow', () => {
    test('follows the peer and reports the new state', async () => {
        await expect(handleDmToggleFollow({ ...peerParams(), currentlyFollowing: false })).resolves.toEqual({
            following: true,
        });
        expect(lensProvider.follow).toHaveBeenCalledWith(PEER_ADDRESS);
        expect(lensProvider.unfollow).not.toHaveBeenCalled();
    });

    test('unfollows when the DM app says it is already following', async () => {
        await expect(handleDmToggleFollow({ ...peerParams(), currentlyFollowing: true })).resolves.toEqual({
            following: false,
        });
        expect(lensProvider.unfollow).toHaveBeenCalledWith(PEER_ADDRESS);
        expect(lensProvider.follow).not.toHaveBeenCalled();
    });

    test('asks for a login instead of following, and reports nothing happened', async () => {
        storeState.lensProfile = null;

        await expect(handleDmToggleFollow({ ...peerParams(), currentlyFollowing: false })).resolves.toBeNull();
        expect(openLoginModalWithGuard).toHaveBeenCalledWith({ source: Source.Lens });
        expect(lensProvider.follow).not.toHaveBeenCalled();
    });

    test('rejects so the DM app can report the failure in its own snackbar', async () => {
        const error = new Error('lens said no');
        lensProvider.follow.mockRejectedValue(error);

        await expect(handleDmToggleFollow({ ...peerParams(), currentlyFollowing: false })).rejects.toThrow(error);
    });

    test('rejects when the provider refuses by resolving false', async () => {
        // The provider reports a refusal without throwing, and the follow decorator has already
        // rolled the host cache back. Reporting success here would leave the DM app toasting a
        // follow that did not happen.
        lensProvider.follow.mockResolvedValue(false);

        await expect(handleDmToggleFollow({ ...peerParams(), currentlyFollowing: false })).rejects.toThrow();
    });

    test('rejects when the provider refuses an unfollow by resolving false', async () => {
        lensProvider.unfollow.mockResolvedValue(false);

        await expect(handleDmToggleFollow({ ...peerParams(), currentlyFollowing: true })).rejects.toThrow();
    });

    test('rejects with a message, since an empty one does not survive the bridge', async () => {
        // The bridge sends `error.message` and treats an empty string as "no error", so a rejection
        // without a message would reach the DM app as a silent success.
        lensProvider.follow.mockResolvedValue(false);

        await expect(handleDmToggleFollow({ ...peerParams(), currentlyFollowing: false })).rejects.toThrow(
            /Failed to follow/,
        );
    });
});

describe('handleDmToggleMute', () => {
    test('confirms before muting, exactly as the profile UI does', async () => {
        await expect(handleDmToggleMute({ ...peerParams(), currentlyMuted: false })).resolves.toEqual({ muted: true });
        expect(openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1);
        expect(lensProvider.muteProfile).toHaveBeenCalledWith(PEER_ADDRESS);
    });

    test('reports nothing happened when the user dismisses the confirmation', async () => {
        openAndWaitForCloseConfirmModal.mockResolvedValue(null);

        await expect(handleDmToggleMute({ ...peerParams(), currentlyMuted: false })).resolves.toBeNull();
        expect(lensProvider.muteProfile).not.toHaveBeenCalled();
    });

    test('unmutes without a confirmation — undoing a mute needs no guard', async () => {
        await expect(handleDmToggleMute({ ...peerParams(), currentlyMuted: true })).resolves.toEqual({ muted: false });
        expect(openAndWaitForCloseConfirmModal).not.toHaveBeenCalled();
        expect(lensProvider.unmuteProfile).toHaveBeenCalledWith(PEER_ADDRESS);
    });

    test('asks for a login instead of muting, and reports nothing happened', async () => {
        storeState.lensProfile = null;

        await expect(handleDmToggleMute({ ...peerParams(), currentlyMuted: false })).resolves.toBeNull();
        expect(openLoginModalWithGuard).toHaveBeenCalledWith({ source: Source.Lens });
        expect(openAndWaitForCloseConfirmModal).not.toHaveBeenCalled();
    });

    test('rejects so the DM app can report the failure in its own snackbar', async () => {
        const error = new Error('lens said no');
        lensProvider.muteProfile.mockRejectedValue(error);

        await expect(handleDmToggleMute({ ...peerParams(), currentlyMuted: false })).rejects.toThrow(error);
    });

    test('rejects when the provider refuses by resolving false', async () => {
        // `SetQueryDataForMuteProfile` treats a falsy result as a failure and reverts the host
        // cache, so the DM app must not be told the mute succeeded.
        lensProvider.muteProfile.mockResolvedValue(false);

        await expect(handleDmToggleMute({ ...peerParams(), currentlyMuted: false })).rejects.toThrow(/Failed to mute/);
    });

    test('rejects when the provider refuses an unmute by resolving false', async () => {
        lensProvider.unmuteProfile.mockResolvedValue(false);

        await expect(handleDmToggleMute({ ...peerParams(), currentlyMuted: true })).rejects.toThrow(/Failed to unmute/);
    });
});
