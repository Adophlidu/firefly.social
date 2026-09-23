import { anySignal } from '@dimensiondev/utils/anySignal';
import { requestIdleCallbackAsync } from '@dimensiondev/utils/requestIdleCallbackAsync';
import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';

import { fetchJson } from '#/helpers/fetchJson.js';
import { BaseLoader } from '#/providers/base/Loader.js';
import type { ResponseJson } from '#/types/utility.js';

export function createWorkerLoader<TData, TResponse>(
    buildUrl: (link: string) => string,
    extract: (data: TResponse) => TData | null,
): BaseLoader<TData> {
    return new (class Loader extends BaseLoader<TData> {
        protected override fetch(url: string, signal?: AbortSignal) {
            return requestIdleCallbackAsync(async () => {
                const timeout = AbortSignal.timeout(30_000);
                const response = await fetchJson<ResponseJson<TResponse>>(buildUrl(url), {
                    signal: signal ? anySignal(timeout, signal) : timeout,
                });
                const data = resolveResponseData(response);
                return extract(data);
            });
        }
    })();
}
