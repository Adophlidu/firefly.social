import { createBatcher } from '@dimensiondev/utils/createBatcher';

import { getFollowedWallets } from '#/providers/firefly/endpoint/isFollowingWallet.js';

interface WalletAddressPayload {
    address: string;
}

async function fetcher(payloads: WalletAddressPayload[]): Promise<Record<string, boolean>> {
    const addresses = payloads.map((payload) => payload.address);
    const followed = new Set(await getFollowedWallets(addresses));
    // Every requested address gets an entry, so `undefined` from the batcher only ever means a failed request.
    return Object.fromEntries(addresses.map((address) => [address, followed.has(address)]));
}

// A list of traders asks about every visible row at once; one request answers them all.
const batchedIsFollowingWallet = createBatcher<WalletAddressPayload, boolean>('isFollowingWallet', fetcher, {
    makeKey: (payload) => payload.address,
    size: 50,
    wait: 50,
});

/** Whether the signed-in user follows the wallet. Concurrent calls share one request. */
export async function isFollowingWallet(address: string): Promise<boolean> {
    const following = await batchedIsFollowingWallet({ address: address.toLowerCase() });
    if (following === undefined) throw new Error('Failed to load the wallet follow status');
    return following;
}
