import { SessionType, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createLensLikeAccount } from '@tests/fixtures/lensAccount.js';

const mocks = vi.hoisted(() => ({
    iframeRequest: vi.fn(),
    ensureCreatedFireflyWallet: vi.fn(),
    getLensProfileOwner: vi.fn(),
    getProfilesByAddress: vi.fn(),
    openAndWaitForCloseAddLensManagerModal: vi.fn(),
    closeLoginModal: vi.fn(),
    loadWagmiClient: vi.fn(),
    getWalletClientRequired: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_ADD_SESSION_SIGNER: 'firefly_wallet_add_session_signer' },
    iframeBridgeProvider: { request: mocks.iframeRequest },
}));
vi.mock('#/configs/wagmiClientLoader.js', () => ({ loadWagmiClient: mocks.loadWagmiClient }));
vi.mock('#/controllers/openAddLensManagerModal.js', () => ({
    openAndWaitForCloseAddLensManagerModal: mocks.openAndWaitForCloseAddLensManagerModal,
}));
vi.mock('#/controllers/openLoginModal.js', () => ({ closeLoginModal: mocks.closeLoginModal }));
vi.mock('#/helpers/ensureCreatedFireflyWallet.js', () => ({
    ensureCreatedFireflyWallet: mocks.ensureCreatedFireflyWallet,
}));
vi.mock('#/helpers/getWalletClientRequired.js', () => ({
    getWalletClientRequired: mocks.getWalletClientRequired,
}));
vi.mock('#/providers/lens/getLensProfileOwner.js', () => ({ getLensProfileOwner: mocks.getLensProfileOwner }));
vi.mock('#/providers/lens/getProfilesByAddress.js', () => ({
    getProfilesByAddress: mocks.getProfilesByAddress,
}));

const { setPrivyAsLensManager, waitForLensManagerPrompt } = await import('#/providers/lens/setPrivyAsLensManager.js');

// isSameEthereumAddress only matches valid 20-byte addresses, so the profile id is address-shaped.
const PROFILE_ID = '0x1111111111111111111111111111111111111111';
const OTHER_PROFILE_ID = '0x4444444444444444444444444444444444444444';
const PRIVY_ADDRESS = '0x2222222222222222222222222222222222222222';
const OWNER_ADDRESS = '0x3333333333333333333333333333333333333333';

const account = createLensLikeAccount(PROFILE_ID, {
    profileSource: Source.Lens,
    source: Source.Lens,
    type: SessionType.Lens,
});

beforeEach(() => {
    vi.clearAllMocks();
    mocks.ensureCreatedFireflyWallet.mockResolvedValue({ address: PRIVY_ADDRESS });
});

describe('setPrivyAsLensManager', () => {
    it('resolves true without binding when the firefly wallet already owns or manages the profile', async () => {
        mocks.getProfilesByAddress.mockResolvedValue([{ profileId: PROFILE_ID }]);

        await expect(setPrivyAsLensManager(account)).resolves.toBe(true);

        expect(mocks.getProfilesByAddress).toHaveBeenCalledWith(PRIVY_ADDRESS);
        expect(mocks.getLensProfileOwner).not.toHaveBeenCalled();
        expect(mocks.loadWagmiClient).not.toHaveBeenCalled();
        expect(mocks.openAndWaitForCloseAddLensManagerModal).not.toHaveBeenCalled();
    });

    it('binds the manager when the wallet does not manage the profile yet', async () => {
        mocks.getProfilesByAddress.mockResolvedValue([{ profileId: OTHER_PROFILE_ID }]);
        mocks.getLensProfileOwner.mockResolvedValue(OWNER_ADDRESS);
        mocks.loadWagmiClient.mockResolvedValue({ wagmiConfig: 'wagmi-config' });
        mocks.getWalletClientRequired.mockResolvedValue({ account: { address: OWNER_ADDRESS } });
        mocks.openAndWaitForCloseAddLensManagerModal.mockResolvedValue(true);

        await expect(setPrivyAsLensManager(account)).resolves.toBe(true);

        expect(mocks.getLensProfileOwner).toHaveBeenCalledWith(account.profile);
        expect(mocks.closeLoginModal).toHaveBeenCalled();
        expect(mocks.openAndWaitForCloseAddLensManagerModal).toHaveBeenCalledWith({
            profile: account.profile,
            manager: PRIVY_ADDRESS,
        });
    });

    it('holds waitForLensManagerPrompt until the user answers the prompt', async () => {
        mocks.getProfilesByAddress.mockResolvedValue([{ profileId: OTHER_PROFILE_ID }]);
        mocks.getLensProfileOwner.mockResolvedValue(OWNER_ADDRESS);
        mocks.loadWagmiClient.mockResolvedValue({ wagmiConfig: 'wagmi-config' });
        mocks.getWalletClientRequired.mockResolvedValue({ account: { address: OWNER_ADDRESS } });
        let answer: (value: boolean) => void = () => {};
        mocks.openAndWaitForCloseAddLensManagerModal.mockReturnValue(
            new Promise<boolean>((resolve) => {
                answer = resolve;
            }),
        );

        // no prompt open: nothing to wait for
        await expect(waitForLensManagerPrompt()).resolves.toBeUndefined();

        const binding = setPrivyAsLensManager(account);
        await vi.waitFor(() => expect(mocks.openAndWaitForCloseAddLensManagerModal).toHaveBeenCalled());

        const onSettled = vi.fn();
        const waiting = waitForLensManagerPrompt().then(onSettled);
        await Promise.resolve();
        await Promise.resolve();
        expect(onSettled).not.toHaveBeenCalled();

        answer(false);
        await expect(binding).resolves.toBe(false);
        await waiting;
        expect(onSettled).toHaveBeenCalled();
    });
});
