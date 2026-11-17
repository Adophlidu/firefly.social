import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import type { PolymarketAccount } from '#/services/polymarket/types.js';

function assertProxyAddress(data: PolymarketAccount): PolymarketAccount {
    if (!data.proxyAddress?.trim()) {
        throw new Error('Polymarket account not found');
    }
    return data;
}

/** Fetches the user's Polymarket proxy address (GET /polymarket/v1/polymarket/getAccount). */
export async function fetchPolymarketAccount(signal?: AbortSignal): Promise<PolymarketAccount> {
    const data = await requestFireflyApi<PolymarketAccount>('/polymarket/v1/polymarket/getAccount', { signal });
    return assertProxyAddress(data);
}

/** Creates or completes Polymarket onboarding (POST /polymarket/v1/polymarket/createAccount). */
async function createPolymarketAccount(): Promise<PolymarketAccount> {
    const data = await requestFireflyApi<PolymarketAccount>('/polymarket/v1/polymarket/createAccount', {
        method: 'POST',
        body: {},
    });
    return assertProxyAddress(data);
}

/** The proxy address, creating the Polymarket account first for a user who has none. */
export async function ensurePolymarketProxyAddress(): Promise<string> {
    try {
        return (await fetchPolymarketAccount()).proxyAddress;
    } catch {
        return (await createPolymarketAccount()).proxyAddress;
    }
}
