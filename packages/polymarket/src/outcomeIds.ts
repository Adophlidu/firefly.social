import { parseJson } from '@dimensiondev/utils/parseJson';

/** The Gamma market fields that carry a market's outcome ids. */
export interface PolymarketOutcomeIdsSource {
    /** Protocol version, `v1` (CTF) or `v2`. Some backend-built rows omit it; those are read as v1. */
    version?: string | null;
    /** CTF token ids, a JSON-encoded array on Gamma, a plain array on some backend rows. */
    clobTokenIds?: string | string[] | null;
    /** Protocol v2 position ids, a plain array on Gamma. */
    positionIds?: string | string[] | null;
}

function parseIds(value: string | string[] | null | undefined): string[] {
    if (!value) return [];
    const ids = Array.isArray(value) ? value : (parseJson<string[]>(value) ?? []);
    return ids.map((id) => String(id).trim()).filter(Boolean);
}

/**
 * Returns a market's outcome ids (the trading / order book / price asset ids), in `outcomes` order.
 *
 * Polymarket picks the field by `version` even when both are present: `positionIds` for v2,
 * `clobTokenIds` for v1. Gamma also fills `positionIds` on many v1 markets with ids that have no
 * order book, so reading the wrong field breaks prices and orders.
 * https://docs.polymarket.com/migrate/polymarket-v2/api-integrations
 */
export function getPolymarketOutcomeIds(market: PolymarketOutcomeIdsSource | null | undefined): string[] {
    if (!market) return [];
    return parseIds(market.version === 'v2' ? market.positionIds : market.clobTokenIds);
}
