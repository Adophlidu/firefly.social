import { PredictionCrypto } from '#/constants/bets.js';
import { collapsePeriodicCryptoEvents, toTime } from '#/helpers/prediction/category/collapsePeriodicCryptoEvents.js';
import { resolveCryptoCoinFromEventListData } from '#/helpers/prediction/category/cryptoCoinPatterns.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

/**
 * Quick Buy keeps only BTC / ETH / SOL, displayed in that coin-priority order (requirement §1.1.4).
 * Events sharing a coin keep their original (volume) order — `Array#sort` is stable, so the gamma
 * volume ordering is preserved within each coin bucket.
 */
export const CRYPTO_QUICK_BUY_COIN_PRIORITY: readonly PredictionCrypto[] = [
    PredictionCrypto.Bitcoin,
    PredictionCrypto.Ethereum,
    PredictionCrypto.Solana,
];

function coinPriority(coin: PredictionCrypto): number {
    return CRYPTO_QUICK_BUY_COIN_PRIORITY.indexOf(coin);
}

/**
 * Drop markets whose resolution window already passed. Polymarket leaves recurring crypto markets
 * flagged `active` long after their endDate, so the `closed=false` fetch filter alone lets stale
 * high-volume BTC cycles bury the current ETH/SOL markets. Open-ended events (no endDate) are kept.
 */
function isQuickBuyEventLive(event: PolymarketEventListData): boolean {
    const endTime = toTime(event.endDate);
    return endTime === null || endTime >= Date.now();
}

/**
 * Quick Buy = BTC/ETH/SOL only (dropping past-window markets), collapsed to one card per coin ×
 * period (FW-8060 — current window wins), sorted by coin priority (BTC → ETH → SOL), preserving
 * volume order within each coin.
 */
export function filterAndSortCryptoQuickBuyEvents(events: PolymarketEventListData[]): PolymarketEventListData[] {
    return collapsePeriodicCryptoEvents(events.filter(isQuickBuyEventLive))
        .map((event) => ({ event, coin: resolveCryptoCoinFromEventListData(event) }))
        .filter(
            (entry): entry is { event: PolymarketEventListData; coin: PredictionCrypto } =>
                entry.coin !== undefined && coinPriority(entry.coin) !== -1,
        )
        .sort((a, b) => coinPriority(a.coin) - coinPriority(b.coin))
        .map((entry) => entry.event);
}

/**
 * True once every Quick Buy coin already has a (collapsed) card among `events`. Quick Buy pages
 * gamma with this as the stop condition (FW-8060): the collapsed list is capped at one card per
 * coin, so once all coins are present, further pages can only hold duplicate windows — without
 * this guard the footer's in-view auto-fetch pages the whole tag forever while the list stays
 * 3 cards tall. Missing coins keep paging until the raw pages are exhausted.
 */
export function hasAllQuickBuyCoins(events: PolymarketEventListData[]): boolean {
    const collapsed = filterAndSortCryptoQuickBuyEvents(events);
    const coins = new Set(collapsed.map((event) => resolveCryptoCoinFromEventListData(event)));
    return CRYPTO_QUICK_BUY_COIN_PRIORITY.every((coin) => coins.has(coin));
}
