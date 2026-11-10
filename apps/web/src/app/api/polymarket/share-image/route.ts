import { compose } from '@dimensiondev/utils/compose';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import type { PolymarketShareImageParams } from '#/helpers/polymarketShareImage.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { createPolymarketShareImage } from '#/services/polymarketShareImage/index.js';

const MAX_TEXT_LENGTH = 300;
const MAX_URL_LENGTH = 2048;
const MAX_WINNINGS_ITEMS = 50;

const Text = z.string().max(MAX_TEXT_LENGTH);
const ImageUrl = z.string().max(MAX_URL_LENGTH).optional();
const Amount = z.number().finite();

const IdentitySchema = z.object({
    displayName: Text,
    avatarUrl: ImageUrl,
});

const TeamSchema = z.object({
    name: Text,
    logo: ImageUrl,
});

const SportSchema = z.object({
    home: TeamSchema,
    away: TeamSchema,
    score: z.tuple([Amount, Amount]).optional(),
    predicted: z.discriminatedUnion('kind', [
        z.object({ kind: z.literal('team'), team: TeamSchema }),
        z.object({ kind: z.literal('draw') }),
    ]),
});

const PositionSchema = z.object({
    type: z.literal('position'),
    title: Text,
    outcome: Text,
    status: z.enum(['active', 'won', 'lost']),
    pnlRate: Amount,
    totalCost: Amount,
    avgPrice: Amount,
    currentPnl: Amount.optional(),
    identity: IdentitySchema,
    imageUrl: ImageUrl,
    sport: SportSchema.optional(),
    variant: z.literal('timeline').optional(),
});

const WinningsSchema = z.object({
    type: z.literal('winnings'),
    totalWon: Amount,
    items: z
        .array(
            z.object({
                title: Text,
                cost: Amount,
                won: Amount,
                pnlRate: Amount,
                image: ImageUrl,
            }),
        )
        .max(MAX_WINNINGS_ITEMS),
    identity: IdentitySchema,
});

const ShareImageParamsSchema = z.discriminatedUnion('type', [PositionSchema, WinningsSchema]);

/**
 * FW-7810 — renders the Polymarket position / winnings share card to a PNG. POST because the params
 * (winnings rows especially) do not fit in a URL. Remote images are fetched only from the allow-listed
 * hosts in `helpers/imageProxy.ts`.
 */
export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const params: PolymarketShareImageParams = ShareImageParamsSchema.parse(await request.json());
    const png = await createPolymarketShareImage(params);

    return new Response(new Uint8Array(png), {
        headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'no-store',
        },
    });
});
