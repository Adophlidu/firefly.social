import { resolvePerpsMarketIconUrl } from '@dimensiondev/perps-core/utils';
import { Transformer } from '@napi-rs/image';

import { normalizeCoinIconSvg } from '#/helpers/perps/normalizeCoinIconSvg.js';

const UPSTREAM_TIMEOUT_MS = 10_000;
const MAX_SVG_BYTES = 512 * 1024;

/**
 * The Hyperliquid icon of a perps market as a PNG data URI, for satori and resvg, which cannot
 * take the remote SVG as it is. Null on any failure; the caller renders its placeholder.
 *
 * @param coin raw or market name ("BTC", "BTC-USDC", "xyz:TSLA"); the URL is built from it, so
 * the request only ever goes to Hyperliquid's icon path.
 */
export async function fetchPerpsCoinIconAsDataUri(coin: string, size: number): Promise<string | null> {
    try {
        const response = await fetch(resolvePerpsMarketIconUrl(coin), {
            redirect: 'error',
            signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        });
        if (!response.ok) return null;
        const text = await response.text();
        if (text.length > MAX_SVG_BYTES) return null;

        const svg = normalizeCoinIconSvg(text, size);
        if (!svg) return null;
        // @napi-rs/image 1.7.0 `fromSvg` draws at 1x into a 2x canvas: crop back to the stated size.
        const png = await Transformer.fromSvg(svg).crop(0, 0, size, size).png();
        return `data:image/png;base64,${png.toString('base64')}`;
    } catch {
        return null;
    }
}
