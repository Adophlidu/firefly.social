import { ONE_HOUR } from '@dimensiondev/workers-shared/constants/duration.js';
import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';

import { getTrendingChannels } from '#/suggested-channels/getSuggestedChannels.js';

const CHANNELS_PER_SOURCE = 3;

const QuerySchema = z.object({
    // Callers derive it from the viewer and the current hour; it only steers the shuffle.
    seed: z.string().max(128).optional(),
});

const SuggestedChannelsRoute = new Hono().get(
    '/suggested-channels',
    zValidator('query', QuerySchema, (result, c) => {
        if (!result.success) {
            return c.json({ success: false, error: { code: 40001, message: result.error.message } }, 400);
        }
        return;
    }),
    (c) => {
        const { seed } = c.req.valid('query');
        const hour = Math.floor(Date.now() / 1000 / ONE_HOUR);
        const data = getTrendingChannels(seed ?? `${hour}`, CHANNELS_PER_SOURCE);
        c.header('Cache-Control', 'public, max-age=300');
        return c.json({ success: true, data });
    },
);

export { SuggestedChannelsRoute };
