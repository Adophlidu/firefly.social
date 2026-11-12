import type { WalletProfiles } from '@dimensiondev/types/firefly';

import { isPrivyMPCWallet } from '#/helpers/isMPCWallet.js';

/** The Firefly-hosted (Privy) EVM and Solana wallets of a Firefly account. */
export function getFireflyAccountWallets(
    relatedProfile: Pick<WalletProfiles, 'walletProfiles' | 'solanaWalletProfiles'>,
) {
    const evm = relatedProfile.walletProfiles.find(isPrivyMPCWallet);
    const solana = relatedProfile.solanaWalletProfiles.find(isPrivyMPCWallet);
    return {
        evmAddress: evm?.address ?? null,
        solanaAddress: solana?.address ?? null,
    };
}
