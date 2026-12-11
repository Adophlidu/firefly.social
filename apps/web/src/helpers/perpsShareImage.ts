import { SITE_URL } from '@dimensiondev/envs/web';

/**
 * What the perps position share card shows. The result is the return in percent only: a dollar
 * amount would give away the size of the sharer's account. Prices arrive formatted.
 */
export interface PerpsShareImageParams {
    /** Raw Hyperliquid market name: `BTC`, or `xyz:TSLA` for a builder-deployed dex. */
    coin: string;
    side: 'long' | 'short';
    leverage: number;
    /** Return on equity in percent, e.g. 38.42 or -21.07. */
    roe: number;
    entryPrice: string;
    /** The mark price of an open position, or the average exit price when `closed`. */
    markPrice: string;
    /** A closed (or cut) trade rather than an open position: the card labels its result and exit. */
    closed?: boolean;
    identity: {
        displayName: string;
        avatarUrl?: string;
    };
}

/**
 * What the weekly recap card shows: counts and percentages only, never a dollar amount (no PnL,
 * volume or account value). Optional fields are left off the card when they could not be computed.
 */
export interface PerpsRecapShareImageParams {
    variant: 'recap';
    closedTrades: number;
    /** Percent, 0–100. */
    winRate: number;
    /** Percent of the closed trades that were longs, 0–100. */
    longShare: number;
    /** Raw Hyperliquid market name. */
    mostTradedCoin?: string;
    /** Price move in percent, unleveraged. */
    bestTrade?: { coin: string; percent: number };
    /** Return of the account over the week, in percent. */
    weekReturn?: number;
    /** End of the 7-day window, unix milliseconds. */
    endTime: number;
    identity: PerpsShareImageParams['identity'];
}

export const PERPS_SHARE_IMAGE_FILE_NAME = 'firefly_perps_position.png';
export const PERPS_CLOSED_SHARE_IMAGE_FILE_NAME = 'firefly_perps_trade.png';
export const PERPS_RECAP_SHARE_IMAGE_FILE_NAME = 'firefly_perps_weekly_recap.png';
/** The card is 750x1060, the size of the prediction share cards. */
export const PERPS_SHARE_IMAGE_ASPECT_RATIO = '750 / 1060';

/** The link posted with the card: the market, opening the order form on the sharer's side. */
export function toPerpsShareLink(coin: string, side: PerpsShareImageParams['side']): string {
    return `${SITE_URL}/perpetuals/${encodeURIComponent(coin)}?trade=${side}`;
}

/** The link posted with the recap card: the most traded market, without an order side. */
export function toPerpsRecapShareLink(coin: string): string {
    return `${SITE_URL}/perpetuals/${encodeURIComponent(coin)}`;
}

/** `+38.42%` / `-21.07%`; past ±10,000% the decimals go, so the card's hero line always fits. */
export function formatPerpsShareRoe(roe: number): string {
    const sign = roe < 0 ? '-' : '+';
    const value = Math.abs(roe);
    return `${sign}${value >= 10_000 ? Math.round(value).toLocaleString('en-US') : value.toFixed(2)}%`;
}
