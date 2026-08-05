export const MINIMUM_POLYMARKET_MARKET_BUY_USD = 2;

export function meetsPolymarketMarketBuyMinimum(amount: number) {
    return amount >= MINIMUM_POLYMARKET_MARKET_BUY_USD;
}
