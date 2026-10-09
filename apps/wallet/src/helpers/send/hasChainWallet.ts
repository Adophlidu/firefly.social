import type { NetworkType } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';

/** Minimal profile shape the chain-wallet check reads. */
interface ProfileWithOrigin {
    identity: { source: Source };
    __origin__: unknown;
}

/**
 * Whether a wallet-profile list contains a wallet on the network — the same
 * predicate the Select Wallet sheet filters its rows with.
 */
export function hasChainWalletProfile(profiles: readonly ProfileWithOrigin[], networkType: NetworkType): boolean {
    return profiles.some(
        (profile) =>
            profile.identity.source === Source.Wallet &&
            (profile.__origin__ as WalletProfile | null)?.blockchain === networkType,
    );
}
