import type { TokenAsset } from '@dimensiondev/types/firefly';
import { createBatcher } from '@dimensiondev/utils/createBatcher';
import { uniq } from 'lodash-es';

import { getMultiChainTokenList } from '#/providers/firefly/endpoint/getMultiChainTokenList.js';

interface WalletChainPayload {
    address: string;
    chainId: number;
}

function makeKey(address: string, chainId: number) {
    return `${chainId}:${address.toLowerCase()}`;
}

async function fetcher(payloads: WalletChainPayload[]): Promise<Record<string, TokenAsset[]>> {
    // `muti-chain` takes address and chain lists, and each row names its wallet and chain.
    const assets = await getMultiChainTokenList(
        uniq(payloads.map((payload) => payload.address)),
        uniq(payloads.map((payload) => payload.chainId)),
    );
    const result: Record<string, TokenAsset[]> = Object.fromEntries(
        payloads.map((payload) => [makeKey(payload.address, payload.chainId), []]),
    );
    for (const asset of assets) {
        result[makeKey(asset.address, Number(asset.chainIndex))]?.push(asset);
    }

    return result;
}

const batchedGetWalletTokenAssets = createBatcher<WalletChainPayload, TokenAsset[]>('getWalletTokenAssets', fetcher, {
    makeKey: (payload) => makeKey(payload.address, payload.chainId),
    size: 20,
    wait: 50,
});

/** The wallet's token balances on one chain. Concurrent calls share one request. */
export async function getWalletTokenAssets(address: string, chainId: number): Promise<TokenAsset[]> {
    const assets = await batchedGetWalletTokenAssets({ address, chainId });
    if (assets === undefined) throw new Error('Failed to load the wallet token assets');
    return assets;
}
