import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import type { PolymarketAccount, PolymarketWalletBalance } from '#/services/polymarket/types.js';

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

/** Predict wallet balance (GET /v1/polymarket/wallet/balance?address=<proxy>&proxy=true). */
export async function fetchPolymarketWalletBalance(
    proxyAddress: string,
    signal?: AbortSignal,
): Promise<PolymarketWalletBalance> {
    return requestFireflyApi<PolymarketWalletBalance>('/v1/polymarket/wallet/balance', {
        auth: false,
        query: { address: proxyAddress.trim(), proxy: true },
        signal,
    });
}
