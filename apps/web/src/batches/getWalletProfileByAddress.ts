import { createBatcher } from '@dimensiondev/utils/createBatcher';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';

import {
    getWalletProfilesByAddresses,
    normalizeWalletAddress,
} from '#/providers/firefly/endpoint/getWalletProfilesByAddresses.js';
import type { WalletProfileInfo } from '#/providers/types/Firefly.js';

interface WalletAddressPayload {
    address: string;
}

type WalletProfiles = Record<string, WalletProfileInfo | null>;

/**
 * Extra requests one failed batch may spend narrowing the failure down. Isolating a single bad
 * address in a batch of 50 takes about 12 (two halves per level); when the whole service is down
 * the budget stops the batch from turning into ~100 requests.
 */
const MAX_FALLBACK_REQUESTS = 16;

async function fetchProfiles(addresses: string[]): Promise<WalletProfiles> {
    const profiles = await getWalletProfilesByAddresses(addresses);
    // Every requested address gets an entry, so `undefined` from the batcher only ever means a failed request.
    return Object.fromEntries(addresses.map((address) => [address, profiles[address] ?? null]));
}

/**
 * A failed request is retried in two halves, recursively down to single addresses, so one address
 * the backend chokes on fails only its own caller. Addresses left out of the result (their request
 * failed, or the budget ran out) resolve to `undefined` in the batcher, which callers see as an error.
 */
async function fetchProfilesSplitting(addresses: string[], budget: { remaining: number }): Promise<WalletProfiles> {
    try {
        return await fetchProfiles(addresses);
    } catch {
        if (addresses.length < 2 || budget.remaining < 2) return {};
        budget.remaining -= 2;
        const middle = Math.ceil(addresses.length / 2);
        const halves = await Promise.all([
            fetchProfilesSplitting(addresses.slice(0, middle), budget),
            fetchProfilesSplitting(addresses.slice(middle), budget),
        ]);
        return Object.assign({}, ...halves);
    }
}

async function fetcher(payloads: WalletAddressPayload[]): Promise<WalletProfiles> {
    const addresses = payloads.map((payload) => payload.address);
    // An address that is no wallet address at all has no profile; it is not sent, so it cannot fail the batch.
    const valid = addresses.filter((address) => isValidAddress(address, false));
    const invalid = Object.fromEntries(
        addresses.filter((address) => !valid.includes(address)).map((address) => [address, null]),
    );
    if (!valid.length) return invalid;
    const profiles = await fetchProfilesSplitting(valid, { remaining: MAX_FALLBACK_REQUESTS });
    return { ...invalid, ...profiles };
}

// A leaderboard page asks for up to 100 traders at once; 50 per request keeps each response small.
const batchedGetWalletProfile = createBatcher<WalletAddressPayload, WalletProfileInfo | null>(
    'getWalletProfileByAddress',
    fetcher,
    { makeKey: (payload) => payload.address, size: 50, wait: 50 },
);

/** The social profiles linked to a wallet; null when it has none. Concurrent calls share one request. */
export async function getWalletProfileByAddress(address: string): Promise<WalletProfileInfo | null> {
    const profile = await batchedGetWalletProfile({ address: normalizeWalletAddress(address) });
    if (profile === undefined) throw new Error('Failed to load the wallet profile');
    return profile;
}
