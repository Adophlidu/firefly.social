import { decodeHtmlEntities } from '#/decodeHtmlEntities.js';

const COIN_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** EVM contract address or base58 Solana mint. */
const ADDRESS = /^(?:0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/;
const SYMBOL = /^[A-Za-z0-9.$-]{1,24}$/;

/** A listed coin, keyed by CoinGecko id (same key as `/token/cex/:id`). */
export interface TokenCardCexTarget {
    kind: 'cex';
    coingeckoId: string;
    symbol?: string;
}

/** An on-chain token, keyed by chain id + contract address (`/token/dex/:chainId/:address`). */
export interface TokenCardDexTarget {
    kind: 'dex';
    chainId: number;
    address: string;
    symbol?: string;
}

export type TokenCardTarget = TokenCardCexTarget | TokenCardDexTarget;

/**
 * Parse a `@firefly/token-card` payload into a lookup target. The payload carries
 * identity only — one of the CEX path (`coingecko_id`) or the DEX path
 * (`chain_id` + `address`). Extra keys, both paths at once, or neither → null,
 * so the client renders nothing rather than a broken card.
 */
export function parseTokenCardPayload(payload: Record<string, unknown>): TokenCardTarget | null {
    const { coingecko_id: coingeckoId, chain_id: chainId, address, symbol } = payload;

    const displaySymbol = typeof symbol === 'string' && SYMBOL.test(symbol) ? symbol : undefined;

    const hasCex = coingeckoId !== undefined;
    const hasDex = chainId !== undefined || address !== undefined;
    if (hasCex === hasDex) return null;

    if (hasCex) {
        if (typeof coingeckoId !== 'string' || !COIN_ID.test(coingeckoId)) return null;
        return { kind: 'cex', coingeckoId, symbol: displaySymbol };
    }

    if (typeof chainId !== 'number' || !Number.isInteger(chainId) || chainId < 1) return null;
    if (typeof address !== 'string' || !ADDRESS.test(address)) return null;
    return { kind: 'dex', chainId, address, symbol: displaySymbol };
}

export interface TokenCardData {
    name: string;
    symbol: string;
    logo?: string;
    priceUsd?: number;
    /** 24h price change, in percent (e.g. -3.2 for -3.2%). */
    changePercent24h?: number;
    marketCapUsd?: number;
    volume24hUsd?: number;
    fdvUsd?: number;
    /** CoinGecko market-cap rank, CEX only. */
    rank?: number;
    /** firefly.social token detail page for this token. */
    href: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Firefly REST wraps the body in `{ data: … }`; some routes return the object directly. */
export function unwrapFireflyData(body: unknown): Record<string, unknown> | null {
    if (!isPlainObject(body)) return null;
    return isPlainObject(body.data) ? body.data : body;
}

function toNumber(value: unknown): number | undefined {
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
}

/** Market cap / volume / FDV of 0 means "not reported" — drop it rather than render "$0". */
function toPositive(value: unknown): number | undefined {
    const n = toNumber(value);
    return n !== undefined && n > 0 ? n : undefined;
}

function toLogo(image: unknown): string | undefined {
    if (typeof image === 'string' && image) return image;
    if (!isPlainObject(image)) return undefined;

    for (const key of ['small', 'thumb', 'large'] as const) {
        const url = image[key];
        if (typeof url === 'string' && url) return url;
    }

    return undefined;
}

/** Map `/v2/token/single_token` (CEX) onto the compact card shape. */
export function parseCexTokenDetail(raw: unknown, coingeckoId: string, siteUrl: string): TokenCardData | null {
    const data = unwrapFireflyData(raw);
    if (!data) return null;

    const market = isPlainObject(data.market_data) ? data.market_data : {};
    const name = typeof data.name === 'string' ? decodeHtmlEntities(data.name) : '';
    const symbol = typeof data.symbol === 'string' ? decodeHtmlEntities(data.symbol) : '';
    if (!name && !symbol) return null;

    return {
        name: name || symbol,
        symbol: symbol.toUpperCase(),
        logo: toLogo(data.image),
        priceUsd: toNumber(market.token_price_usd),
        changePercent24h: toNumber(market.price_change_percentage_24h),
        marketCapUsd: toPositive(market.market_cap_usd),
        volume24hUsd: toPositive(market.volume_usd_24h),
        fdvUsd: toPositive(market.fully_diluted_valuation),
        rank: toNumber(data.market_cap_rank),
        href: `${siteUrl}/token/cex/${encodeURIComponent(coingeckoId)}`,
    };
}

/** Map `/v1/dex/coin/detail` (DEX) onto the compact card shape. */
export function parseDexTokenDetail(
    raw: unknown,
    chainId: number,
    address: string,
    siteUrl: string,
): TokenCardData | null {
    const data = unwrapFireflyData(raw);
    if (!data) return null;

    const market = isPlainObject(data.market_data) ? data.market_data : {};
    const name = typeof data.name === 'string' ? decodeHtmlEntities(data.name) : '';
    const symbol = typeof data.symbol === 'string' ? decodeHtmlEntities(data.symbol) : '';
    if (!name && !symbol) return null;

    return {
        name: name || symbol,
        symbol: symbol.toUpperCase(),
        logo: toLogo(data.image),
        priceUsd: toNumber(market.token_price_usd),
        changePercent24h: toNumber(market.price_change_percentage_24h),
        marketCapUsd: toPositive(market.market_cap_usd),
        volume24hUsd: toPositive(market.volume_usd_24h),
        fdvUsd: toPositive(market.fdv_usd),
        href: `${siteUrl}/token/dex/${chainId}/${encodeURIComponent(address)}`,
    };
}
