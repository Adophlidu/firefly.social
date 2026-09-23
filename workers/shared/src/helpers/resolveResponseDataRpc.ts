import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';

import type { ResponseJsonRpc } from '#/types/firefly.js';

export function resolveResponseDataRpc<T>(response: ResponseJsonRpc<T>, message?: string): T {
    const data = resolveResponseData(response, message);
    return data.result;
}
