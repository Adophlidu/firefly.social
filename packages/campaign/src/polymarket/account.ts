import type { RequestFireflyApi } from '#/app/fireflyApi.js';

export interface PolymarketAccount {
    address: string;
    proxyAddress: string;
}

/** GET /v1/polymarket/wallet/balance: cash + position split of the Predict wallet. */
export interface PolymarketWalletBalance {
    wallet: string;
    /** Cash + position market value. */
    balance: number;
    /** On-chain USDC available to trade. */
    cash_balance: number;
    position_balance: number;
}

/** Thrown when the signed-in user has no Polymarket account yet. */
export const POLYMARKET_ACCOUNT_NOT_FOUND = 'Polymarket account not found';

function assertProxyAddress(data: PolymarketAccount): PolymarketAccount {
    if (!data.proxyAddress?.trim()) throw new Error(POLYMARKET_ACCOUNT_NOT_FOUND);
    return data;
}

/** The signed-in user's Polymarket account (proxy address) and the Predict wallet balance. */
export function createPolymarketAccountApi(requestFireflyApi: RequestFireflyApi) {
    async function fetchPolymarketAccount(signal?: AbortSignal): Promise<PolymarketAccount> {
        const data = await requestFireflyApi<PolymarketAccount>('/polymarket/v1/polymarket/getAccount', { signal });
        return assertProxyAddress(data);
    }

    async function createPolymarketAccount(): Promise<PolymarketAccount> {
        const data = await requestFireflyApi<PolymarketAccount>('/polymarket/v1/polymarket/createAccount', {
            method: 'POST',
            body: {},
        });
        return assertProxyAddress(data);
    }

    return {
        fetchPolymarketAccount,

        /** The proxy address, creating the Polymarket account first for a user who has none. */
        async ensurePolymarketProxyAddress(): Promise<string> {
            try {
                return (await fetchPolymarketAccount()).proxyAddress;
            } catch {
                return (await createPolymarketAccount()).proxyAddress;
            }
        },

        /** Public: no token needed. */
        fetchPolymarketWalletBalance(proxyAddress: string, signal?: AbortSignal): Promise<PolymarketWalletBalance> {
            return requestFireflyApi<PolymarketWalletBalance>('/v1/polymarket/wallet/balance', {
                auth: false,
                query: { address: proxyAddress.trim(), proxy: true },
                signal,
            });
        },
    };
}
