import { Source } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { getEnsNameFromWalletProfile } from '@dimensiondev/web3/resolvers/getEnsNameFromWalletProfile';
import type { Address } from 'viem';

import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { filterAndSortWalletProfiles, isFireflyVerified } from '#/helpers/sortWalletProfiles.js';

/** A wallet of a multi-address social match, as a Select Wallet sheet row. */
export interface SelectWalletRow {
    address: Address;
    /** ENS name of the wallet; drives the name-over-address row variant. */
    ens?: string;
    /** Stamp avatar derived from the ENS; only set together with `ens`. */
    avatar?: string;
    isPrimary: boolean;
    isFirefly: boolean;
}

/**
 * Rows of the Select Wallet sheet (Figma 2882:25697): the wallets of a
 * multi-address social match, ordered Primary > Firefly wallet > ENS (FW-8185).
 */
export function buildSelectWalletRows(wallets: WalletProfile[]): SelectWalletRow[] {
    return filterAndSortWalletProfiles(wallets).map((wallet) => {
        const ens = getEnsNameFromWalletProfile(wallet);
        return {
            address: wallet.address,
            ens,
            ...(ens ? { avatar: getStampAvatarByProfileId(Source.Wallet, ens) } : {}),
            isPrimary: wallet.isDefault === true,
            isFirefly: isFireflyVerified(wallet),
        };
    });
}
