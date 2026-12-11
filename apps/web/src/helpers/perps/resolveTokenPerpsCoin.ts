/**
 * Hyperliquid quotes its lowest-priced tokens per 1,000 units under a `k` name, so their market
 * cannot be found by the token's symbol. The list is fixed: such a market appears a few times a
 * year, and matching any `k` + symbol at runtime would cost a second guess for every other token.
 */
const KILO_MARKET_SYMBOLS: ReadonlySet<string> = new Set(['PEPE', 'SHIB', 'BONK', 'FLOKI', 'LUNC', 'NEIRO']);
const KILO_UNITS = 1_000;

/**
 * The Hyperliquid coin a token symbol trades under, and how many tokens one unit of it stands for
 * (divide the market's mark price by `units` to compare it with the token's spot price).
 */
export function resolveTokenPerpsCoin(symbol: string): { coin: string; units: number } {
    const upper = symbol.toUpperCase();
    return KILO_MARKET_SYMBOLS.has(upper) ? { coin: `k${upper}`, units: KILO_UNITS } : { coin: upper, units: 1 };
}
