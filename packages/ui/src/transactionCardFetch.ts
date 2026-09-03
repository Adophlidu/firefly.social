import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { parseSwapDetail, type TransactionCardData, type TransactionCardTarget } from '#/transactionCardData.js';

/** Fetch the compact transaction card data from Firefly's public swap API. */
export async function fetchTransactionCard(
    target: TransactionCardTarget,
    signal?: AbortSignal,
): Promise<TransactionCardData | null> {
    const url = new URL('/v1/swap/detail', FIREFLY_ROOT_URL);
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ list: [{ hash: target.hash, chain_id: target.chainId }], is_realtime: false }),
        signal,
    });
    if (!response.ok) throw new Error(`Transaction request failed (${response.status})`);
    return parseSwapDetail(await response.json(), target.chainId, target.hash, SITE_URL_OFFICIAL);
}
