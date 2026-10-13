import { first } from '@dimensiondev/workers-shared/helpers/first.js';

import type { SearchTokenInfo } from '#/types.js';

/**
 * Pick the symbol search result to resolve. /v2/token/search sorts by 24h volume
 * across every chain, so when the caller asked for a chain, prefer a result on
 * that chain (directly or through one of its platforms) over the global first.
 */
export function pickSearchTokenInfo(
    infos: SearchTokenInfo[] | undefined,
    chainId: number | undefined,
): { chain_id: number; contract_address: string } | undefined {
    if (chainId) {
        const direct = infos?.find((x) => x.chain_id === chainId && x.contract_address);
        if (direct) return { chain_id: direct.chain_id, contract_address: direct.contract_address };

        for (const info of infos ?? []) {
            const platform = info.platform_info?.find((x) => x.chain_id === chainId && x.token_address);
            if (platform) return { chain_id: chainId, contract_address: platform.token_address };
        }
    }

    const info = first(infos);
    return info ? { chain_id: info.chain_id, contract_address: info.contract_address } : undefined;
}
