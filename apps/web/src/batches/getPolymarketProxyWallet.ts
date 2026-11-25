import { PredictionPlatform } from '@dimensiondev/enums';
import { createBatcher } from '@dimensiondev/utils/createBatcher';

import { getPredictionPortfolio } from '#/providers/firefly/prediction/getPredictionPortfolio.js';

interface WalletPayload {
    wallet: string;
}

async function fetcher(payloads: WalletPayload[]): Promise<Record<string, string | null>> {
    const wallets = payloads.map((payload) => payload.wallet);
    const { result } = await getPredictionPortfolio(wallets, { platform: PredictionPlatform.Polymarket });
    const proxies = new Map(
        (result ?? [])
            .filter((item) => item.platform === PredictionPlatform.Polymarket && item.wallet && item.proxy)
            .map((item) => [item.wallet.toLowerCase(), item.proxy.toLowerCase()]),
    );
    return Object.fromEntries(wallets.map((wallet) => [wallet, proxies.get(wallet) ?? null]));
}

const batchedGetPolymarketProxyWallet = createBatcher<WalletPayload, string | null>(
    'getPolymarketProxyWallet',
    fetcher,
    { makeKey: (payload) => payload.wallet, size: 50, wait: 50 },
);

/** The Polymarket proxy wallet of an EVM wallet; null when it has none. Concurrent calls share one request. */
export async function getPolymarketProxyWallet(wallet: string): Promise<string | null> {
    const proxy = await batchedGetPolymarketProxyWallet({ wallet: wallet.toLowerCase() });
    if (proxy === undefined) throw new Error('Failed to load the Polymarket proxy wallet');
    return proxy;
}
