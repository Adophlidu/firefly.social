import type { SocialSourceInURL } from '@dimensiondev/enums';
import type { Context } from 'hono';

import { FIREFLY_SOCIAL_ROOT_URL } from '#/constants/metadata.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { resolveResponseDataRpc } from '#/helpers/resolveResponseDataRpc.js';
import { urlcat } from '#/helpers/urlcat.js';
import type { ResponseJsonRpc } from '#/types/firefly.js';

export async function fetchFireflyRpc<T>(
    source: SocialSourceInURL,
    method: string,
    params: Record<string, unknown>,
    c: Context,
): Promise<T> {
    try {
        const response = await fetchJson<ResponseJsonRpc<T>>(urlcat(FIREFLY_SOCIAL_ROOT_URL, '/api/rpc'), {
            method: 'POST',
            body: JSON.stringify({
                method,
                source,
                params,
            }),
            context: c,
        });
        const data = resolveResponseDataRpc(response);
        return data;
    } catch (error) {
        console.error(
            '[fetchFireflyRpc] Failed to invoke firefly rpc /api/rpc',
            JSON.stringify({
                method,
                source,
                params: JSON.stringify(params),
            }),
            error,
        );
        throw error;
    }
}
