import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import type { TokenWithMarket } from '@dimensiondev/workers-token';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { SearchRWATokensResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

const RWA_SEARCH_PAGE_SIZE = 20;
const MAX_EXACT_STOCK_CANDIDATES = 3;

function resolveRWAChainId(chainId: number) {
    return isSolanaChain(chainId) ? 101 : chainId;
}

export async function searchRWATokens(query: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/token/rwa/search', {
        query,
        page: 1,
        size: RWA_SEARCH_PAGE_SIZE,
    });
    const response = await fireflySessionHolder.fetch<SearchRWATokensResponse>(url);
    return resolveFireflyResponseData(response).list;
}

export async function getSameStockRWATokens(chainId: number, address: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/token/rwa/tokens', {
        chain_id: chainId,
        address,
    });
    const response = await fireflySessionHolder.fetch<SearchRWATokensResponse>(url);
    return resolveFireflyResponseData(response).list;
}

export async function findRWATokensByStockCandidates(tokens: readonly TokenWithMarket[]) {
    const candidates: Array<{ chainId: number; address: string }> = [];
    const seen = new Set<string>();

    for (const token of tokens) {
        if (!token.is_stock || typeof token.chainId !== 'number' || !token.address) continue;
        const chainId = resolveRWAChainId(token.chainId);
        const normalizedAddress = isSolanaChain(chainId) ? token.address : token.address.toLowerCase();
        const key = `${chainId}:${normalizedAddress}`;
        if (seen.has(key)) continue;
        seen.add(key);
        candidates.push({ chainId, address: token.address });
        if (candidates.length === MAX_EXACT_STOCK_CANDIDATES) break;
    }

    let requestError: unknown;
    for (const candidate of candidates) {
        try {
            const rwaTokens = await getSameStockRWATokens(candidate.chainId, candidate.address);
            if (rwaTokens.length) return rwaTokens;
        } catch (error) {
            requestError = error;
        }
    }

    if (requestError) throw requestError;
    return [];
}
