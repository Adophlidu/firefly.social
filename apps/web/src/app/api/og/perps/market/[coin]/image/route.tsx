import { resolvePerpsMarketIconBackground } from '@dimensiondev/perps-core/utils';
import type { NextRequestContext } from '@dimensiondev/types';
import { parsePerpsCardPayload, type PerpsCardData } from '@dimensiondev/ui/perpsCardData';
import { fetchPerpsCard } from '@dimensiondev/ui/perpsCardFetch';
import { compose } from '@dimensiondev/utils/compose';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { ImageResponse } from 'next/og.js';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import { createProxyImageResponse } from '#/helpers/createProxyImageResponse.js';
import { getDefaultOgImageUrl } from '#/helpers/getDefaultOgImageUrl.js';
import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { OgImage as Image } from '#/helpers/og/OgImage.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { fetchPerpsCoinIconAsDataUri } from '#/services/fetchPerpsCoinIcon.js';
import { getSatoriFonts } from '#/services/getSatoriFonts.js';

const OG_FONT_FAMILY = '"Inter", "NotoSans"';
const PIXEL_FONT_FAMILY = '"Bedstead"';

// The card shows a live price, so crawlers and CDNs may keep it for a few minutes only.
const CACHE_CONTROL = 'public, s-maxage=300, max-age=300';

// Same family as the share cards: the Firefly gradient around a dark ticket. Drawn here rather
// than loaded as a background image, so the card needs no asset besides the coin icon.
async function PerpsMarketOpenGraphImage({ market }: { market: PerpsCardData }) {
    const coinLogo = await fetchPerpsCoinIconAsDataUri(market.coin, 128);
    const price = market.markPriceUsd !== undefined ? formatPrice(market.markPriceUsd) : undefined;
    const change = market.changePercent24h;
    const isUp = change !== undefined && change >= 0;

    return (
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                padding: '44px 56px 40px',
                background: 'linear-gradient(180deg, #6b57d6 0%, #b984ee 55%, #ffa3d3 100%)',
                fontFamily: OG_FONT_FAMILY,
                color: '#ffffff',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontFamily: PIXEL_FONT_FAMILY,
                    fontWeight: 700,
                    fontSize: '34px',
                    lineHeight: '34px',
                    letterSpacing: '4px',
                }}
            >
                <span>FIREFLY PERPS</span>
                <span style={{ letterSpacing: '0px' }}>firefly.social</span>
            </div>

            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    flex: 1,
                    marginTop: '32px',
                    padding: '48px 56px',
                    borderRadius: '48px',
                    background: '#07080a',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
                    {coinLogo ? (
                        <Image
                            src={coinLogo}
                            alt="coin"
                            width={112}
                            height={112}
                            style={{
                                background: resolvePerpsMarketIconBackground(market.coin) || '#ffffff',
                                borderRadius: '999px',
                            }}
                        />
                    ) : null}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <span style={{ fontSize: '56px', lineHeight: '56px', fontWeight: 700 }}>
                            {market.name}-USDC
                        </span>
                        <span style={{ fontSize: '28px', lineHeight: '28px', color: 'rgba(255,255,255,0.6)' }}>
                            {market.maxLeverage ? `Perpetual · Up to ${market.maxLeverage}x` : 'Perpetual'}
                        </span>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '28px', fontWeight: 700 }}>
                    <span style={{ fontSize: '112px', lineHeight: '112px' }}>{price ? `$${price}` : '--'}</span>
                    {change === undefined ? null : (
                        <span style={{ fontSize: '48px', lineHeight: '76px', color: isUp ? '#0cbb75' : '#fa4646' }}>
                            {isUp ? '+' : '-'}
                            {Math.abs(change).toFixed(2)}%
                        </span>
                    )}
                </div>

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '28px',
                        lineHeight: '28px',
                        color: 'rgba(255,255,255,0.6)',
                    }}
                >
                    <span>Long or short on Firefly</span>
                    <span>Powered by Hyperliquid</span>
                </div>
            </div>
        </div>
    );
}

const ParamsSchema = z.object({
    coin: z.string().optional(),
});

export const GET = compose(withRequestErrorHandler(), async (_request: NextRequest, context?: NextRequestContext) => {
    const { coin } = await getParamsWithZodSchema(ParamsSchema, context);
    const target = coin ? parsePerpsCardPayload({ coin }) : null;
    if (!target) return createProxyImageResponse(getDefaultOgImageUrl());

    const market = await fetchPerpsCard(target).catch(() => null);
    if (!market) return createProxyImageResponse(getDefaultOgImageUrl());

    return new ImageResponse(await PerpsMarketOpenGraphImage({ market }), {
        width: 1200,
        height: 630,
        fonts: await getSatoriFonts(['Inter', 'NotoSans', 'Bedstead']),
        headers: { 'Cache-Control': CACHE_CONTROL },
    });
});
