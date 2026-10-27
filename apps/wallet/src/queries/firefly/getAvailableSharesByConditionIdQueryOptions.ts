import { queryOptions } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import type { Address } from 'viem';

import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export function getAvailableSharesByConditionIdQueryOptions(
    proxyAddress: Address,
    conditionId: string,
    tokenId: string,
) {
    return queryOptions({
        queryKey: ['polymarket-positions-info', proxyAddress.toLowerCase(), conditionId, tokenId],
        async queryFn() {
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
