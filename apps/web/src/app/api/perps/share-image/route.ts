import { compose } from '@dimensiondev/utils/compose';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import type { PerpsRecapShareImageParams, PerpsShareImageParams } from '#/helpers/perpsShareImage.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { createPerpsRecapShareImage, createPerpsShareImage } from '#/services/perpsShareImage/index.js';

// A formatted price as the client sends it: "$61,631.0".
const Price = z
    .string()
    .max(32)
    .regex(/^\$[\d,]+(?:\.\d+)?$/);

const Coin = z
    .string()
    .max(64)
    .regex(/^(?:[a-z][a-z0-9]*:)?[A-Za-z0-9]{1,32}$/);

const Identity = z.object({
    displayName: z.string().min(1).max(300),
    avatarUrl: z.string().max(2048).optional(),
});

/** Past ±1,000,000% a percent is noise; clamped so the card's line always fits. */
const MAX_PERCENT = 1_000_000;
const Percent = z
    .number()
    .finite()
    .transform((value) => Math.min(MAX_PERCENT, Math.max(-MAX_PERCENT, value)));
const Share = z.number().finite().min(0).max(100);

// A week a little in the future is tolerated for clock skew; later is clamped to now.
const RecapShareImageParamsSchema = z.object({
    variant: z.literal('recap'),
    closedTrades: z.number().int().min(1).max(1_000_000),
    winRate: Share,
    longShare: Share,
    mostTradedCoin: Coin.optional(),
    bestTrade: z.object({ coin: Coin, percent: Percent }).optional(),
    weekReturn: Percent.optional(),
    endTime: z
        .number()
        .int()
        .min(Date.UTC(2023, 0, 1))
        .transform((value) => Math.min(value, Date.now())),
    identity: Identity,
});

const ShareImageParamsSchema = z.object({
    coin: Coin,
    side: z.enum(['long', 'short']),
    leverage: z.number().finite().min(1).max(200),
    roe: z.number().finite(),
    entryPrice: Price,
    markPrice: Price,
    closed: z.boolean().optional(),
    identity: Identity,
});

function isRecapRequest(body: unknown) {
    return typeof body === 'object' && body !== null && 'variant' in body && body.variant === 'recap';
}

/**
 * Renders the perps position share card, or the weekly recap card (`variant: 'recap'`), to a PNG. POST like the prediction card, so the name
 * does not travel in a URL. The coin icon comes from Hyperliquid's icon path only and the avatar
 * only from the hosts allow-listed in `helpers/imageProxy.ts`.
 */
export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const body: unknown = await request.json();
    let png: Buffer;
    if (isRecapRequest(body)) {
        const params: PerpsRecapShareImageParams = RecapShareImageParamsSchema.parse(body);
        png = await createPerpsRecapShareImage(params);
    } else {
        const params: PerpsShareImageParams = ShareImageParamsSchema.parse(body);
        png = await createPerpsShareImage(params);
    }

    return new Response(new Uint8Array(png), {
        headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'no-store',
        },
    });
});
