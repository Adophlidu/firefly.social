import type { PredictionPositionDataForUI } from '#/types/prediction.js';

/** An open "Yes" Polymarket position; `tokenId` defaults to a value derived from the condition. */
export function createPredictionPosition(
    overrides: Partial<PredictionPositionDataForUI> & { conditionId: string },
): PredictionPositionDataForUI {
    const tokenId = overrides.tokenId ?? `token-${overrides.conditionId}`;
    return {
        Id: tokenId,
        vote_status: 'Yes',
        event_slugs: [],
        marketSlug: `market-${overrides.conditionId}`,
        shares: 10,
        avg_price: 0.5,
        cur_price: 0.6,
        pnl: 1,
        pnl_rate: 0.2,
        total_buy: 5,
        IsClaim: false,
        is_closed: false,
        tokenId,
        outcomeIndex: 0,
        ...overrides,
    };
}
