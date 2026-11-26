import { MetadataAttributeType } from '@dimensiondev/enums';

import { isFiniteNumber } from '#/helpers/ltp1/protocol.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';

/**
 * The `firefly.position` attribute: the author's position snapshot at publish
 * time. A Firefly extension, not part of LTP-1, and deliberately outside
 * `ltp1.context` because the spec forbids position data inside contexts
 * (validator: "Unsupported position data"). Only web renders it, as the
 * position pill.
 */

/** Firefly side-channel attribute holding the author's position snapshot. */
export const FIREFLY_POSITION_ATTRIBUTE_KEY = 'firefly.position';

/** Position badges treat a USD value below this as dust: hidden snapshots, `<$0.01` text, dropped positions. */
export const LTP1_TOKEN_DUST_MIN_VISIBLE_USD = 0.01;

/** Token position visibility gate shared by the badge and the compose snapshot. */
export function isTokenPositionVisible(usdValue: number): boolean {
    return Number.isFinite(usdValue) && usdValue >= LTP1_TOKEN_DUST_MIN_VISIBLE_USD;
}

/** Perps position snapshot attached to a comment the author holds a market in. */
export interface Ltp1PerpsPosition {
    schema: 1;
    kind: 'perps';
    /** Raw Hyperliquid coin name, e.g. "BTC" (what the entity tag scopes by). */
    coin: string;
    leverage: number;
    side: 'long' | 'short';
    /** Position notional at comment time (USD). */
    usdValue: number;
}

/** Token holding snapshot attached to a comment the author holds the token in. */
export interface Ltp1TokenPosition {
    schema: 1;
    kind: 'token';
    /** Token symbol for the amount pill; the LTP-1 tags carry no symbol. */
    symbol: string;
    /** Wallet balance in token units at comment time. */
    amount: number;
    /** Balance × token price at comment time (USD). */
    usdValue: number;
}

export type Ltp1FireflyPosition = Ltp1PerpsPosition | Ltp1TokenPosition;

/** The `firefly.position` side-channel attribute (see header). */
export function fireflyPositionAttribute(position: Ltp1FireflyPosition): MetadataAttribute {
    return { key: FIREFLY_POSITION_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON, value: JSON.stringify(position) };
}

function validateFireflyPosition(value: unknown): Ltp1FireflyPosition | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (record.schema !== 1) return null;
    if (record.kind === 'perps') {
        if (typeof record.coin !== 'string' || !record.coin) return null;
        if (record.side !== 'long' && record.side !== 'short') return null;
        if (!isFiniteNumber(record.leverage) || !isFiniteNumber(record.usdValue)) return null;
        return {
            schema: 1,
            kind: 'perps',
            coin: record.coin,
            leverage: record.leverage,
            side: record.side,
            usdValue: record.usdValue,
        };
    }
    if (record.kind === 'token') {
        if (typeof record.symbol !== 'string' || !record.symbol) return null;
        if (!isFiniteNumber(record.amount) || !isFiniteNumber(record.usdValue)) return null;
        return { schema: 1, kind: 'token', symbol: record.symbol, amount: record.amount, usdValue: record.usdValue };
    }
    return null;
}

/**
 * Read the position back from a post's `attributes[]`. Matches by key ONLY —
 * the Lens GraphQL API returns metadata attributes without their `type` — and
 * validates the payload shape, returning null on anything malformed.
 */
export function readFireflyPosition(attributes?: MetadataAttribute[] | null): Ltp1FireflyPosition | null {
    const raw = attributes?.find((attribute) => attribute.key === FIREFLY_POSITION_ATTRIBUTE_KEY)?.value;
    if (typeof raw !== 'string' || !raw) return null;

    try {
        return validateFireflyPosition(JSON.parse(raw));
    } catch {
        return null; // malformed JSON — render no badge, never throw on a foreign post
    }
}
