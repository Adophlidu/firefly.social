import { NetworkType } from '@dimensiondev/enums';
import type { Address } from 'viem';

import type { PrivyLinkedAccount, PrivyWalletResponse } from '#/providers/types/Firefly.js';

/** The Firefly (Privy embedded) wallets of the signed-in account; null where that chain has none yet. */
export interface PrivyWallets {
    evm: Address | null;
    solana: string | null;
}

export const EMPTY_PRIVY_WALLETS: PrivyWallets = { evm: null, solana: null };

/**
 * Reads the embedded wallets from the Privy user (`/v1/privy-api/user`), the same rule the
 * wallet app (`PrivyWalletAutomator`) and the native apps use. `/v2/accountConnection` is not a
 * reliable source for them: an account's embedded wallets can be missing from it entirely.
 */
export function resolvePrivyWalletsFromUser(
    user: { linked_accounts?: PrivyLinkedAccount[] | null } | null | undefined,
): PrivyWallets {
    const embedded = (user?.linked_accounts ?? []).filter(
        (account) => account.type === 'wallet' && account.connector_type === 'embedded' && !!account.address,
    );
    const evm = embedded.find((account) => account.chain_type === 'ethereum')?.address;
    const solana = embedded.find((account) => account.chain_type === 'solana')?.address;
    return {
        evm: (evm as Address | undefined) ?? null,
        solana: solana ?? null,
    };
}

/** Reads the wallets from the response of `/v1/user/create/privy/user`. */
export function resolvePrivyWalletsFromCreated(created: PrivyWalletResponse['data']): PrivyWallets {
    const wallets = created?.wallets ?? [];
    const evm = wallets.find((wallet) => wallet.chain === NetworkType.Ethereum)?.publicAddress;
    const solana = wallets.find((wallet) => wallet.chain === NetworkType.Solana)?.publicAddress;
    return {
        evm: (evm as Address | undefined) ?? null,
        solana: solana ?? null,
    };
}

/** The Firefly wallet exists once both its EVM and its Solana wallet do. */
export function hasPrivyWallets(wallets: PrivyWallets | null | undefined): wallets is PrivyWallets {
    return !!wallets?.evm && !!wallets.solana;
}
