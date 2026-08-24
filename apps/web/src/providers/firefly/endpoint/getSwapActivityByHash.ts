import { delay } from '@dimensiondev/utils/delay';
import { first } from 'lodash-es';
import urlcat from 'urlcat';

import { resolveFireflyResponseData } from '#/helpers/resolveFireflyResponseData.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { SwapActivityDetail } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface Options {
    polling?: boolean;
    waitForToken?: boolean;
    isIntent?: boolean;
}

export async function getSwapActivityByHash(hash: string, chainId: number, options?: Options) {
    const { polling = false, waitForToken = true, isIntent = false } = options ?? {};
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

    const response = await fetchDetail(isIntent);

    const data = resolveFireflyResponseData(response);

    // Backend may return a placeholder entry (e.g. hash: "") for an unindexed tx,
    // so only treat a result with a non-empty hash as found.
    const result = first(data);
    if (result?.hash) return result;

    // fallback to realtime data if not found.
    // with `is_realtime=true`, there is always one result.
    const fetchRealtime = async () => {
        const realResult = await fetchDetail(true);
        const realData = resolveFireflyResponseData(realResult);
        return first(realData);
    };

    const tx = await fetchRealtime();
    if (tx?.hash && (tx.from_token || !waitForToken)) return tx;

    // When polling, retry up to 5 times if backend hasn't indexed swap data yet
    if (polling) {
        for (let i = 0; i < 5; i += 1) {
            await delay(2000);
            const retryTx = await fetchRealtime();
            if (retryTx?.hash && retryTx.from_token) return retryTx;
        }
    }

    return null;
}
