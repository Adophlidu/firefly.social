import { queryClient } from '#/configs/queryClient.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import {
    EMPTY_PRIVY_WALLETS,
    hasPrivyWallets,
    type PrivyWallets,
    resolvePrivyWalletsFromCreated,
    resolvePrivyWalletsFromUser,
} from '#/helpers/resolvePrivyWallets.js';
import { createPrivyWallet } from '#/providers/firefly/endpoint/createPrivyWallet.js';
import { getPrivyUser } from '#/providers/firefly/endpoint/getPrivyUser.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';

/**
 * The signed-in account's Firefly (Privy embedded) wallets, read from `/v1/privy-api/user`.
 * The key carries no account identity, so the viewerScoped meta is what drops the previous
 * account's wallets when the Firefly account switches or logs out.
 */
export const queryMyPrivyWallets = {
    queryKey: ['privyWallets'],
    meta: { viewerScoped: true },
    async queryFn({ signal }: { signal?: AbortSignal }): Promise<PrivyWallets> {
        return resolvePrivyWalletsFromUser(await getPrivyUser(signal));
    },
} as const;

/**
 * Creates the Firefly wallet (the backend call is idempotent) and, once both chains have one,
 * stores them as `queryMyPrivyWallets`' data. The created wallets are used as they come back:
 * the lookup endpoints may lag behind the creation for a moment. A wallet `known` from the lookup
 * fills in a chain the creation response leaves out.
 */
export async function createMyPrivyWallets(known: PrivyWallets = EMPTY_PRIVY_WALLETS): Promise<PrivyWallets> {
    const profileId = fireflySessionHolder.session?.profileId;
    const created = resolvePrivyWalletsFromCreated(await createPrivyWallet());
    const wallets: PrivyWallets = { evm: created.evm ?? known.evm, solana: created.solana ?? known.solana };

    // The account switched while the creation ran: these wallets belong to the previous one.
    if (fireflySessionHolder.session?.profileId !== profileId) return wallets;
    if (!hasPrivyWallets(wallets)) return wallets;

    queryClient.setQueryData(queryMyPrivyWallets.queryKey, wallets);
    // The account's wallet list (settings, My Wallets) learns about them on its next read.
    void queryClient.invalidateQueries({ queryKey: queryMyAllConnections.queryKey });
    return wallets;
}

/** The Firefly wallets, created first when the account does not have both yet. */
export async function ensureMyPrivyWallets(): Promise<PrivyWallets> {
    const wallets = await queryClient.fetchQuery(queryMyPrivyWallets);
    if (hasPrivyWallets(wallets)) return wallets;
    return createMyPrivyWallets(wallets);
}
