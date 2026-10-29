import { compose } from '@dimensiondev/utils/compose';
import type { NextRequest } from 'next/server.js';
import urlcat from 'urlcat';
import { z } from 'zod/v3';

import { ORB_POLL_ENDPOINT } from '#/constants/poll.js';
import { createResponseJsonFromOrb } from '#/helpers/createResponseJsonFromOrb.js';
import { fetchOrbJson } from '#/helpers/fetchOrbJson.js';
import { getHeadersWithZodSchema } from '#/helpers/getHeadersWithZodSchema.js';
import { getJsonBodyWithZodSchema } from '#/helpers/getJsonBodyWithZodSchema.js';
import { getJwtExpiresAt } from '#/helpers/getJwtExpiresAt.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import type { VoteResultResponse } from '#/providers/orb/type.js';

const HeadersSchema = z.object({
    'x-access-token': z.string().min(1, 'No lens access token.'),
});

const BodySchema = z.object({
    postId: z.string(),
    pollOptions: z.array(z.number()).max(10, 'Maximum 10 poll options allowed'),
});

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const { 'x-access-token': lensToken } = getHeadersWithZodSchema(request, HeadersSchema);
    const { postId, pollOptions } = await getJsonBodyWithZodSchema(request, BodySchema);

    const url = urlcat(ORB_POLL_ENDPOINT, '/enable-action');
    const response = await fetchOrbJson<VoteResultResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            task: 'POLL',
            post: postId,
            pollOptions,
        }),
        headers: {
            'x-access-token': lensToken,
        },
    });
    // Orb answers every rejection (expired token, already voted, ...) with the same message, so keep
    // what we sent to tell the cases apart in the runtime logs.
    if (response.status !== 'SUCCESS') {
        const tokenExpiresAt = getJwtExpiresAt(lensToken.replace(/^Bearer /, ''));
        logger.warn('[orb] poll vote failed', {
            postId,
            pollOptions,
            response,
            tokenExpired: tokenExpiresAt ? tokenExpiresAt <= Date.now() : null,
        });
    }
    return createResponseJsonFromOrb(response, 'Failed to vote.');
});
