import { queryOptions } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import type { Address } from 'viem';

import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

/** `null` proxy address: no predict account yet, so no shares without a request. */
export function getAvailableSharesByConditionIdQueryOptions(
    proxyAddress: Address | null,
    conditionId: string,
    tokenId: string,
) {
    return queryOptions({
        queryKey: ['polymarket-positions-info', proxyAddress?.toLowerCase() ?? null, conditionId, tokenId],
        async queryFn() {
            if (!proxyAddress) return [];
            const { positions } = await getFireflyEndpoint().getPolymarketPositions(proxyAddress, {
                status: 'OPEN',
                limit: 200,
                excludeRedeemable: true,
            });
            return positions;
        },
        select(positions) {
            const position = positions.find((x) => x?.conditionId === conditionId && x?.asset === tokenId);
            const n = BigNumber(position?.size ?? 0);
            return n.isFinite() ? n.toFixed() : '0';
        },
    });
}
