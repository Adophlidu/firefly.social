import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { first } from 'lodash-es';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { SwapActivityDetail } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface Options {
    waitForToken?: boolean;
    isIntent?: boolean;
}

export async function getSwapActivityByHash(hash: string, chainId: number, options?: Options) {
    const { waitForToken = true, isIntent = false } = options ?? {};
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/swap/detail');

    const fetchDetail = (isRealtime: boolean) =>
        fireflySessionHolder.fetch<SwapActivityDetail>(url, {
            method: 'POST',
            body: JSON.stringify({
                list: [
                    {
                        hash,
                        chain_id: chainId,
                    },
                ],
                is_realtime: isRealtime,
                is_intent: isIntent || undefined,
            }),
        });

    // An intent order is never indexed as a regular swap, so it can only be read in realtime.
    const response = await fetchDetail(isIntent);

    const data = resolveFireflyResponseData(response);

    // Backend may return a placeholder entry (e.g. hash: "") for an unindexed tx,
    // so only treat a result with a non-empty hash as found.
    const result = first(data);
    if (result?.hash) return result;

    // fallback to realtime data if not found.
    // with `is_realtime=true`, there is always one result.
    // Retrying an unindexed transaction is the caller's job, so that a single call never fans out
    // into more than these two requests.
    const realResult = await fetchDetail(true);
    const tx = first(resolveFireflyResponseData(realResult));
    if (tx?.hash && (tx.from_token || !waitForToken)) return tx;

    return null;
}
