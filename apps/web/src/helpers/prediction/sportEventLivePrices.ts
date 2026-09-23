import type { PolymarketOrderBookData } from '@dimensiondev/types/firefly';

import type { BetsEventDataForUI, BetsMarketDataForUI } from '#/types/prediction.js';

/**
 * Asset ids for every tradable outcome on the sport event detail page — all market
 * groups (moneyline / spread / total / props), unlike the sports-list collector which
 * only watches live moneyline tokens. Resolved markets are skipped: their buttons are
 * gone and the price is settled.
 */
export function collectSportEventMarketAssetIds(markets: BetsMarketDataForUI[]): string[] {
    const ids = new Set<string>();

    for (const market of markets) {
        if (market.isResolved || market.isClosed) continue;

        for (const outcome of market.outcomes) {
            const id = outcome.id?.trim();
            if (id) ids.add(id);
        }
    }

    return [...ids];
}

/**
 * Buy-side display ask per asset id from a one-shot CLOB book fetch (the wallet's
 * bootstrap pattern): seeds buttons before the WebSocket pushes its first event.
 * `asks` end with the best ask, the same convention as PredictionMarketBuyButtons and
 * the wallet BetEventClient. An empty ask side yields no seed — the SSR price stays.
 */
export function resolveOrderBookSeedPrices(
    books: PolymarketOrderBookData[] | null | undefined,
): Record<string, string> {
    if (!books?.length) return {};

    const seeds: Record<string, string> = {};
    for (const book of books) {
        const assetId = book.asset_id?.trim();
        if (!assetId) continue;

        const ask = book.asks.length ? book.asks[book.asks.length - 1]?.price?.trim() : undefined;
        if (ask) seeds[assetId] = ask;
    }

    return seeds;
}

function resolveLiveOutcomePrice(
    assetId: string | undefined,
    livePrices: Record<string, string>,
    seedPrices: Record<string, string>,
): string | undefined {
    const id = assetId?.trim();
    if (!id) return undefined;

    return livePrices[id] ?? seedPrices[id];
}

/**
 * Overlay live prices onto a sport event for display: WS best_ask first, order-book
 * seed ask second, otherwise the SSR price stands (same ask-side convention as
 * PredictionMarketBuyButtons / wallet BetEventClient). Returns the input event object
 * unchanged when no outcome price actually changed, so memoized sections that received
 * no tick keep their referential equality and skip re-rendering.
 */
export function applySportEventLivePrices(
    event: BetsEventDataForUI,
    livePrices: Record<string, string>,
    seedPrices: Record<string, string>,
): BetsEventDataForUI {
    if (!Object.keys(livePrices).length && !Object.keys(seedPrices).length) return event;

    let anyMarketChanged = false;
    const markets = event.markets.map((market) => {
        let anyOutcomeChanged = false;
        const outcomes = market.outcomes.map((outcome) => {
            const override = resolveLiveOutcomePrice(outcome.id, livePrices, seedPrices);
            if (!override || override === outcome.price) return outcome;

            anyOutcomeChanged = true;
            return { ...outcome, price: override };
        });

        if (!anyOutcomeChanged) return market;
        anyMarketChanged = true;
        return { ...market, outcomes };
    });

    if (!anyMarketChanged) return event;
    return { ...event, markets };
}
