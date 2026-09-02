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
    openAndWaitForCloseTipsModal,
    openLoginModalWithGuard,
    openPreviewMediaModal,
    refreshActiveLensSession,
    storeState,
} = vi.hoisted(() => ({
    enqueueWarningMessage: vi.fn(),
    envState: { NEXT_PUBLIC_TIPS: 'enabled' },
    formatFireflyProfilesFromWalletProfiles: vi.fn(),
    getAllPlatformProfileByIdentity: vi.fn(),
    getAllPlatformProfileFromFirefly: vi.fn(),
    openAndWaitForCloseTipsModal: vi.fn(),
    openLoginModalWithGuard: vi.fn(),
    openPreviewMediaModal: vi.fn(),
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
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard }));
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
    handleDmOpenPreviewMedia,
    handleDmRefreshLensSession,
    handleDmRequestTip,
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

function tipParams() {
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

        await expect(handleDmRequestTip(tipParams())).resolves.toEqual({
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

        await expect(handleDmRequestTip(tipParams())).resolves.toEqual({ ineligible: true, reason: 'self-tip' });
        expect(openAndWaitForCloseTipsModal).not.toHaveBeenCalled();
    });

    test('asks for a Firefly login instead of opening the modal', async () => {
        storeState.fireflySession = null;

        await expect(handleDmRequestTip(tipParams())).resolves.toBeNull();
        expect(openLoginModalWithGuard).toHaveBeenCalled();
        expect(openAndWaitForCloseTipsModal).not.toHaveBeenCalled();
    });

    test('warns and declines when the peer has no wallet', async () => {
        formatFireflyProfilesFromWalletProfiles.mockReturnValue([
            { ...walletProfile(PEER_ADDRESS), identity: { source: Source.Lens, id: 'bob' } },
        ]);

        await expect(handleDmRequestTip(tipParams())).resolves.toEqual({ ineligible: true, reason: 'no-wallet' });
        expect(enqueueWarningMessage).toHaveBeenCalled();
        expect(openAndWaitForCloseTipsModal).not.toHaveBeenCalled();
    });

    test('reports the confirmed tip back to the DM app', async () => {
        const pending = handleDmRequestTip(tipParams());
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
        const pending = handleDmRequestTip(tipParams());
        await vi.waitFor(() => expect(openAndWaitForCloseTipsModal).toHaveBeenCalled());

        resolveTipsModal();

        await expect(pending).resolves.toBeNull();
    });

    test('surfaces a failure to look the peer up', async () => {
        const error = new Error('network down');
        getAllPlatformProfileFromFirefly.mockRejectedValue(error);

        // The DM app turns the rejection into its own snackbar, so the host must not toast too.
        await expect(handleDmRequestTip(tipParams())).rejects.toThrow(error);
        expect(enqueueWarningMessage).not.toHaveBeenCalled();
    });
});
