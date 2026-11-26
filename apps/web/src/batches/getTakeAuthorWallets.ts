import { createBatcher } from '@dimensiondev/utils/createBatcher';

import { pickTakeAuthorWallets, type TakeAuthorWallets } from '#/helpers/takes/takeBadges.js';
import { getWalletProfilesByLensAccounts } from '#/providers/firefly/endpoint/getWalletProfilesByLensAccounts.js';

interface LensAccountPayload {
    account: string;
}

async function fetcher(payloads: LensAccountPayload[]): Promise<Record<string, TakeAuthorWallets | null>> {
    const accounts = payloads.map((payload) => payload.account);
    const profiles = await getWalletProfilesByLensAccounts(accounts);
    // Every requested account gets an entry, so `undefined` from the batcher only ever means a failed request.
    return Object.fromEntries(accounts.map((account) => [account, pickTakeAuthorWallets(profiles[account])]));
}

const batchedGetTakeAuthorWallets = createBatcher<LensAccountPayload, TakeAuthorWallets | null>(
    'getTakeAuthorWallets',
    fetcher,
    { makeKey: (payload) => payload.account, size: 50, wait: 50 },
);

/** The Lens account's Firefly (Privy) wallets; null when it has none. Concurrent calls share one request. */
export async function getTakeAuthorWallets(lensAccount: string): Promise<TakeAuthorWallets | null> {
    const wallets = await batchedGetTakeAuthorWallets({ account: lensAccount.toLowerCase() });
    if (wallets === undefined) throw new Error('Failed to load the Take author wallets');
    return wallets;
}
