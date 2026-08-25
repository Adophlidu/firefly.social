import type { BetsMarketDataForUI } from '#/types/prediction.js';

/**
 * Condition ids of every market leg on an event page, including the draw/away
 * legs of 3-way merged sport markets. formatEvents keeps only the home leg's
 * conditionId at the top level and nests the rest in originalMoneylineMarkets,
 * so a plain `markets.map((x) => x.conditionId)` misses orders/positions on
 * those legs.
 */
export function collectMarketConditionIds(markets: readonly BetsMarketDataForUI[]): string[] {
    const ids: string[] = [];
    for (const market of markets) {
        if (market.conditionId) ids.push(market.conditionId);

        for (const original of market.originalMoneylineMarkets ?? []) {
            if (original.conditionId) ids.push(original.conditionId);
        }
    }

    return ids;
}
