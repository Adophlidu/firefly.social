import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';

import type { Response } from '#/providers/types/Firefly.js';
import type { KooEnvelope } from '#/providers/types/Koo.js';

export function resolveKooEnvelope<T>(response: Response<KooEnvelope<T>>): { result: T; cursor?: string } {
    const data = resolveFireflyResponseData(response);
    if (data.error) {
        throw new Error(typeof data.error === 'string' ? data.error : 'KooSocial upstream request failed');
    }
    if (data.result === undefined) {
        throw new Error('KooSocial returned an empty result');
    }
    return { result: data.result, cursor: data.cursor?.bottom || undefined };
}
