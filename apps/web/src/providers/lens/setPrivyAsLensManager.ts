import { Source } from '@dimensiondev/enums';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { runInSafe } from '@dimensiondev/utils/runInSafe';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';

import { loadWagmiClient } from '#/configs/wagmiClientLoader.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { openAndWaitForCloseAddLensManagerModal } from '#/controllers/openAddLensManagerModal.js';
import { closeLoginModal } from '#/controllers/openLoginModal.js';
import { ensureCreatedFireflyWallet } from '#/helpers/ensureCreatedFireflyWallet.js';
import { getWalletClientRequired } from '#/helpers/getWalletClientRequired.js';
import { getLensProfileOwner } from '#/providers/lens/getLensProfileOwner.js';
import { getProfilesByAddress } from '#/providers/lens/getProfilesByAddress.js';
import type { Account } from '#/providers/types/Account.js';

let pendingPrompt: Promise<unknown> | null = null;

/**
 * Resolves once no "Lens Auto Login" prompt is waiting on the user. The prompt closes the
 * login modal before it opens, so a caller that reads "the login modal closed" as "the login
 * is done" (the /signup flow) has to wait for it before moving on. Resolves at once when no
 * prompt is open.
 */
export async function waitForLensManagerPrompt(): Promise<void> {
    await pendingPrompt?.catch(() => undefined);
}

export async function setPrivyAsLensManager(account: Account): Promise<Boolean> {
    if (account.profile.source !== Source.Lens) throw new Error('This function only works for Lens.');

    // 1. get privy wallet
    const privyEvmAddress = (await ensureCreatedFireflyWallet('eth'))?.address;
    if (!privyEvmAddress) throw new Error('Failed to ensure Firefly wallet');

    // 2. try adding signer for privy
    runInSafe(() =>
        iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_ADD_SESSION_SIGNER,
            {
                address: privyEvmAddress,
                signers: [], // !: For on-device this should be empty array, only can specify a special signer for TEE
            },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        ),
    );

    // 3. check if already bound — expected on re-login: the Firefly wallet already
    //    owns/manages this profile, so there is nothing to bind and no owner
    //    permission needed.
    const profiles = await getProfilesByAddress(privyEvmAddress);
    if (profiles.some((x) => isSameEthereumAddress(account.profile.profileId, x.profileId))) {
        return true;
    }

    // 4. get lens owner address
    const ownerAddress = await getLensProfileOwner(account.profile);
    if (!ownerAddress) throw new Error('Failed to find lens profile owner.');

    // 5. ensure current wallet is owner
    const { wagmiConfig } = await loadWagmiClient();
    const walletClient = await getWalletClientRequired(wagmiConfig, undefined, { silent: true });
    if (!isSameEthereumAddress(walletClient.account.address, ownerAddress))
        throw new Error('Only lens owner can bind manager.');

    closeLoginModal();

    // 6. bind manager
    const prompt = openAndWaitForCloseAddLensManagerModal({
        profile: account.profile,
        manager: privyEvmAddress,
    });
    pendingPrompt = prompt;

    try {
        return (await prompt) === true;
    } finally {
        if (pendingPrompt === prompt) pendingPrompt = null;
    }
}
