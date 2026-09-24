import { TipsNotificationType } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';
import { cache } from 'react';

import { withServerDeadline } from '#/helpers/withDeadline.js';
import { logger } from '#/libs/Logger.js';
import { getSwapActivityByHash } from '#/providers/firefly/endpoint/getSwapActivityByHash.js';
import { getTipsTransactionDetail } from '#/providers/firefly/endpoint/getTipsTransactionDetail.js';
import type { SwapActivity, TipsDetail } from '#/providers/types/Firefly.js';

export type TransactionPageData = { kind: 'tips'; data: TipsDetail } | { kind: 'swap'; data: SwapActivity };

async function getCachedTransactionPageData(chainId: number, hash: string): Promise<TransactionPageData | null> {
    'use cache';
    cacheLife({ revalidate: 3600 });

    // Kick the swap lookup off first so a tips transaction is never stuck behind a
    // stalled swap warehouse read; on a healthy backend both settle in ~1s.
    const swapPromise = runInSafeAsync(() => getSwapActivityByHash(hash, chainId, { waitForToken: false }));
    const tips = await runInSafeAsync(() => getTipsTransactionDetail(hash, TipsNotificationType.Tip));
    if (tips) return { kind: 'tips', data: tips };

    const swap = await swapPromise;
    if (swap) return { kind: 'swap', data: swap };

    return null;
}

const TX_PAGE_DATA_DEADLINE_MS = 6_000;

// React `cache()` keeps generateMetadata and page.tsx on the same request-scoped result.
// A deadline miss (e.g. the swap warehouse stalling) degrades the page to `SwapDetail`'s
// client-side fetch instead of truncating the RSC stream and crashing hydration (FW-8219);
// the cached call keeps running and still warms the cache for the next request.
export const getTransactionPageData = cache(
    async (chainId: number, hash: string): Promise<TransactionPageData | null> => {
        const result = await withServerDeadline(
            () => getCachedTransactionPageData(chainId, hash),
            TX_PAGE_DATA_DEADLINE_MS,
        );
        if (!result.done) {
            logger.warn('[ssr-deadline] tx page data fetch timed out', { chainId, hash });
            return null;
        }
        return result.value;
    },
);
