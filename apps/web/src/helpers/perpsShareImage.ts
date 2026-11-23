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
    markPrice: string;
    identity: {
        displayName: string;
        avatarUrl?: string;
    };
}

export const PERPS_SHARE_IMAGE_FILE_NAME = 'firefly_perps_position.png';
/** The card is 750x1060, the size of the prediction share cards. */
export const PERPS_SHARE_IMAGE_ASPECT_RATIO = '750 / 1060';

/** The link posted with the card: the market, opening the order form on the sharer's side. */
export function toPerpsShareLink(coin: string, side: PerpsShareImageParams['side']): string {
    return `${SITE_URL}/perpetuals/${encodeURIComponent(coin)}?trade=${side}`;
}
