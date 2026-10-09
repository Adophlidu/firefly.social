import type { NetworkType } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';

import { isRiskWallet } from '#/helpers/sortWalletProfiles.js';

/** Minimal profile shape the chain-wallet check reads. */
interface ProfileWithOrigin {
    identity: { source: Source };
    __origin__: unknown;
}

/**
 * Whether a wallet-profile list contains a wallet on the network — the same
 * predicate the Select Wallet sheet filters its rows with, so risk-flagged
 * wallets (which the sheet drops) count as absent here too.
 */
export function hasChainWalletProfile(profiles: readonly ProfileWithOrigin[], networkType: NetworkType): boolean {
    return profiles.some((profile) => {
        if (profile.identity.source !== Source.Wallet) return false;
        const wallet = profile.__origin__ as WalletProfile | null;
        return wallet?.blockchain === networkType && !isRiskWallet(wallet);
    });
}
