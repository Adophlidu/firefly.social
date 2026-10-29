import { envs } from '@dimensiondev/envs/web';
import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { parseJson } from '@dimensiondev/utils/parseJson';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import { getHeadersWithZodSchema } from '#/helpers/getHeadersWithZodSchema.js';
import { getJsonBodyWithZodSchema } from '#/helpers/getJsonBodyWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { TwitterSessionPayload } from '#/providers/twitter/SessionPayload.js';
import type { TwitterMetricsData } from '#/providers/types/Firefly.js';
import { decryptAes256 } from '#/services/crypto.js';

const HeadersSchema = z.object({
    authorization: z.string().min(1, 'Unauthorized'),
});

// The key is sha256(passcode), which unlocks every metrics blob: it travels in the body, never the URL.
const BodySchema = z.object({
    encryptKey: z.string().min(1),
    ciphertext: z.string().min(1),
});

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    getHeadersWithZodSchema(request, HeadersSchema);
    const { ciphertext, encryptKey } = await getJsonBodyWithZodSchema(request, BodySchema);

    const decrypted = decryptAes256(ciphertext, encryptKey, envs.external.NEXT_PUBLIC_PASSCODE_IV);
    const data = parseJson<TwitterMetricsData>(decrypted);
    if (!data) return createErrorResponseJson('Invalid ciphertext', { status: 400 });

    const payload = await TwitterSessionPayload.recordPayload({
        clientId: data.client_id,
        accessToken: data.access_token,
        accessTokenSecret: data.access_token_secret,
        consumerKey: data.consumer_key,
        consumerSecret: data.consumer_secret,
    });

    return createSuccessResponseJson(await TwitterSessionPayload.concealPayload(payload), {
        headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        },
    });
});
