/** Only CoinGecko tokens ranked this high are offered a perps shortcut. */
const MAX_TOKEN_RANK = 500;
/** Spot and mark price of the same asset stay well inside this; a same-symbol stranger does not. */
const MAX_PRICE_DEVIATION = 0.1;

/**
 * Whether a token detail page may offer the perps market found under the token's symbol.
 *
 * Symbols are not unique, so the symbol match alone could put another asset's market on the
 * page. The token must be CoinGecko-listed and ranked, and the market's mark price must agree
 * with the token's spot price.
 */
export function isTokenPerpsMarket(
    token: { id: string | null; rank?: number | null; price?: number },
    markPriceUsd?: number,
): boolean {
    if (!token.id || !token.rank || token.rank > MAX_TOKEN_RANK) return false;
    if (!token.price || !markPriceUsd || token.price <= 0 || markPriceUsd <= 0) return false;
    return Math.abs(markPriceUsd - token.price) / token.price <= MAX_PRICE_DEVIATION;
}
