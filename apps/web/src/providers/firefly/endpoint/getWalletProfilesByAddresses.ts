import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { WalletProfileInfo } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/** EVM addresses are case-insensitive; a Solana address is case-sensitive and stays as is. */
export function normalizeWalletAddress(address: string) {
    return isValidAddressEthereum(address) ? address.toLowerCase() : address;
}

/**
 * Social profiles linked to several wallets, keyed by the address (lowercased when it is an EVM one). The endpoint takes
 * a list and answers with one `{ [address]: profile }` entry per address, so one request covers a
 * whole list of traders. An address the response leaves out is absent from the result.
 */
export async function getWalletProfilesByAddresses(
    addresses: string[],
): Promise<Record<string, WalletProfileInfo | null>> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/wallet/profileinfo/list');
    const response = await fireflySessionHolder.fetch<
        Response<{ walletAddress?: Array<Record<string, WalletProfileInfo | null>> | null }>
    >(url, {
        method: 'POST',
        body: JSON.stringify({
            walletAddress: addresses.map(normalizeWalletAddress),
            is_polymarketProxy: false,
        }),
    });
    const entries = resolveFireflyResponseData(response)?.walletAddress ?? [];
    const result: Record<string, WalletProfileInfo | null> = {};
    for (const entry of entries) {
        for (const [address, profile] of Object.entries(entry ?? {})) {
            result[normalizeWalletAddress(address)] = profile ?? null;
        }
    }

    return result;
}
