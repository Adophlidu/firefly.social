import { POINTS_MOCK_ENABLED } from '#/constants/lolConfig.js';
import { delay } from '#/helpers/delay.js';
import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import type { PolymarketAccount, PolymarketWalletBalance } from '#/services/polymarket/types.js';

/** Deterministic fake proxy used while the points backend is mocked. */
const MOCK_PROXY_ADDRESS = '0x8a92f4c1d3e5b6a7c9d0e1f2a3b4c5d6e41c';

function assertProxyAddress(data: PolymarketAccount): PolymarketAccount {
    if (!data.proxyAddress?.trim()) {
        throw new Error('Polymarket account not found');
    }
    return data;
}

/** Fetches the user's Polymarket proxy address (GET /polymarket/v1/polymarket/getAccount). */
export async function fetchPolymarketAccount(signal?: AbortSignal): Promise<PolymarketAccount> {
    if (POINTS_MOCK_ENABLED) {
        await delay(200);
        return {
            address: MOCK_PROXY_ADDRESS,
            proxyAddress: MOCK_PROXY_ADDRESS,
        };
    }

    const data = await requestFireflyApi<PolymarketAccount>('/polymarket/v1/polymarket/getAccount', { signal });
    return assertProxyAddress(data);
}

/** Creates or completes Polymarket onboarding (POST /polymarket/v1/polymarket/createAccount). */
export async function createPolymarketAccount(): Promise<PolymarketAccount> {
    const data = await requestFireflyApi<PolymarketAccount>('/polymarket/v1/polymarket/createAccount', {
        method: 'POST',
        body: {},
    });
    return assertProxyAddress(data);
}

/** Returns the proxy address, creating the account when getAccount is unavailable. */
export async function ensurePolymarketProxyAddress(): Promise<string> {
    try {
        const account = await fetchPolymarketAccount();
        return account.proxyAddress;
    } catch {
        const account = await createPolymarketAccount();
        return account.proxyAddress;
    }
}

/** Predict wallet balance (GET /v1/polymarket/wallet/balance?address=<proxy>&proxy=true). */
export async function fetchPolymarketWalletBalance(
    proxyAddress: string,
    signal?: AbortSignal,
): Promise<PolymarketWalletBalance> {
    if (POINTS_MOCK_ENABLED) {
        await delay(250);
        // $1,250 cash: eligible, stepper ceiling $1,200.
        return {
            wallet: proxyAddress,
            balance: 1985.4,
            cash_balance: 1250,
            position_balance: 735.4,
        };
    }

    return requestFireflyApi<PolymarketWalletBalance>('/v1/polymarket/wallet/balance', {
        auth: false,
        query: { address: proxyAddress.trim(), proxy: true },
        signal,
    });
}
