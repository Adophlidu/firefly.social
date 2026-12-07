import { EMPTY_LIST } from '@dimensiondev/constants';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { SwapActivityTimeline } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getSwapTimelineByAddress(
    address: string | string[],
    chains: number[],
    tokenAddress?: string,
    indicator?: PageIndicator,
    size = 25,
    signal?: AbortSignal,
) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/user/swaps');
    const response = await fireflySessionHolder.fetch<SwapActivityTimeline>(url, {
        method: 'POST',
        signal,
        body: JSON.stringify({
            walletAddresses: Array.isArray(address) ? address : [address],
            chains: chains.length ? chains.join(',') : undefined,
            tokenAddress,
            size,
            cursor: indicator?.id,
        }),
    });

    const data = resolveFireflyResponseData(response);

    return createPageable(
        data?.result || EMPTY_LIST,
        createIndicator(indicator),
        data?.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
