const COIN = /^(?:[a-z][a-z0-9]*:)?[A-Za-z0-9]{1,32}$/;

export interface PerpsCardTarget {
    /** Raw Hyperliquid market name: `BTC`, or `xyz:TSLA` for a builder-deployed dex. */
    coin: string;
}

/**
 * Parse a `@firefly/perps-card` payload into a lookup target. Identity only —
 * a missing or malformed coin (including a `-USDC` suffix) → null, so the
 * client renders nothing rather than a broken card.
 */
export function parsePerpsCardPayload(payload: Record<string, unknown>): PerpsCardTarget | null {
    const { coin } = payload;
    if (typeof coin !== 'string' || !COIN.test(coin)) return null;
    return { coin };
}

/** The builder dex a market lives on (`xyz` for `xyz:TSLA`), or undefined for the main dex. */
export function perpsDexOf(coin: string): string | undefined {
    const index = coin.indexOf(':');
    return index > 0 ? coin.slice(0, index) : undefined;
}

export interface PerpsCardData {
    coin: string;
    /** Market name without the dex prefix, e.g. `TSLA`. */
    name: string;
    /** Builder dex, when the market isn't on the main dex. */
    dex?: string;
    icon: string;
    maxLeverage?: number;
    markPriceUsd?: number;
    /** 24h price change, in percent. */
    changePercent24h?: number;
    /** Current hourly funding rate, in percent. */
    fundingPercent?: number;
    openInterestUsd?: number;
    volume24hUsd?: number;
    /** firefly.social perpetuals page for this market. */
    href: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toNumber(value: unknown): number | undefined {
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
}

function perpsCoinIconUrl(coin: string): string {
    return `https://app.hyperliquid.xyz/coins/${encodeURIComponent(coin)}.svg`;
}

/**
 * Map Hyperliquid `metaAndAssetCtxs` (`[meta, assetCtxs]`, index-aligned) onto
 * the card for one coin. A missing or delisted market → null.
 */
export function parsePerpsMarket(raw: unknown, coin: string, siteUrl: string): PerpsCardData | null {
    if (!Array.isArray(raw) || raw.length < 2) return null;
    const [meta, contexts] = raw as [unknown, unknown];
    if (!isPlainObject(meta) || !Array.isArray(meta.universe) || !Array.isArray(contexts)) return null;

    const index = meta.universe.findIndex((asset) => isPlainObject(asset) && asset.name === coin);
    if (index < 0) return null;
    const asset = meta.universe[index] as Record<string, unknown>;
    if (asset.isDelisted === true) return null;
    const context = isPlainObject(contexts[index]) ? (contexts[index] as Record<string, unknown>) : {};

    const markPriceUsd = toNumber(context.markPx);
    const previousDayPrice = toNumber(context.prevDayPx);
    const funding = toNumber(context.funding);
    const openInterest = toNumber(context.openInterest);
    const dex = perpsDexOf(coin);

    return {
        coin,
        name: dex ? coin.slice(dex.length + 1) : coin,
        dex,
        icon: perpsCoinIconUrl(coin),
        maxLeverage: toNumber(asset.maxLeverage),
        markPriceUsd,
        changePercent24h:
            markPriceUsd !== undefined && previousDayPrice
                ? ((markPriceUsd - previousDayPrice) / previousDayPrice) * 100
                : undefined,
        fundingPercent: funding !== undefined ? funding * 100 : undefined,
        openInterestUsd:
            openInterest !== undefined && markPriceUsd !== undefined ? openInterest * markPriceUsd : undefined,
        volume24hUsd: toNumber(context.dayNtlVlm),
        href: `${siteUrl}/perpetuals/${encodeURIComponent(coin)}`,
    };
}
