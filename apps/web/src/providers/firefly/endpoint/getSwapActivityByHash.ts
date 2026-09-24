import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { first } from 'lodash-es';
import urlcat from 'urlcat';

import { logger } from '#/libs/Logger.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { SwapActivityDetail } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface Options {
    waitForToken?: boolean;
    isIntent?: boolean;
}

// The indexed lookup can stall indefinitely when the swap warehouse is unhealthy
// (FW-8219): bound each attempt so the realtime fallback below still gets its
// turn and callers' deadlines stay meaningful.
const INDEXED_DETAIL_TIMEOUT_MS = 8_000;
const REALTIME_DETAIL_TIMEOUT_MS = 15_000;

function isTimeoutError(error: unknown): boolean {
    return error instanceof DOMException && error.name === 'TimeoutError';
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
            signal: AbortSignal.timeout(isRealtime ? REALTIME_DETAIL_TIMEOUT_MS : INDEXED_DETAIL_TIMEOUT_MS),
        });

    // An intent order is never indexed as a regular swap, so it can only be read in realtime.
    try {
        const response = await fetchDetail(isIntent);
        const data = resolveFireflyResponseData(response);
        // Backend may return a placeholder entry (e.g. hash: "") for an unindexed tx,
        // so only treat a result with a non-empty hash as found.
        const result = first(data);
        if (result?.hash) return result;
    } catch (error) {
        // A stalled indexed read (warehouse outage) falls through to the realtime
        // lookup below instead of failing the whole detail.
        if (!isTimeoutError(error)) throw error;

        logger.error(`[getSwapActivityByHash] Error fetching swap activity by hash: ${error}`, {
            hash,
            chainId,
            isIntent,
            waitForToken,
        });
    }

    // fallback to realtime data if not found.
    // with `is_realtime=true`, there is always one result.
    // Retrying an unindexed transaction is the caller's job, so that a single call never fans out
    // into more than these two requests.
    const realResult = await fetchDetail(true);
    const tx = first(resolveFireflyResponseData(realResult));
    if (tx?.hash && (tx.from_token || !waitForToken)) return tx;

    return null;
}
