import { compose } from '@dimensiondev/utils/compose';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import type { PerpsShareImageParams } from '#/helpers/perpsShareImage.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { createPerpsShareImage } from '#/services/perpsShareImage/index.js';

// A formatted price as the client sends it: "$61,631.0".
const Price = z
    .string()
    .max(32)
    .regex(/^\$[\d,]+(?:\.\d+)?$/);

const ShareImageParamsSchema = z.object({
    coin: z
        .string()
        .max(64)
        .regex(/^(?:[a-z][a-z0-9]*:)?[A-Za-z0-9]{1,32}$/),
    side: z.enum(['long', 'short']),
    leverage: z.number().finite().min(1).max(200),
    roe: z.number().finite(),
    entryPrice: Price,
    markPrice: Price,
    closed: z.boolean().optional(),
    identity: z.object({
        displayName: z.string().min(1).max(300),
        avatarUrl: z.string().max(2048).optional(),
    }),
});

/**
 * Renders the perps position share card to a PNG. POST like the prediction card, so the name
 * does not travel in a URL. The coin icon comes from Hyperliquid's icon path only and the avatar
 * only from the hosts allow-listed in `helpers/imageProxy.ts`.
 */
export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const params: PerpsShareImageParams = ShareImageParamsSchema.parse(await request.json());
    const png = await createPerpsShareImage(params);

    return new Response(new Uint8Array(png), {
        headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'no-store',
        },
    });
});
