import { TipsNotificationType } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';

import { getSwapActivityByHash } from '#/providers/firefly/endpoint/getSwapActivityByHash.js';
import { getTipsTransactionDetail } from '#/providers/firefly/endpoint/getTipsTransactionDetail.js';
import type { SwapActivity, TipsDetail } from '#/providers/types/Firefly.js';

export type TransactionPageData = { kind: 'tips'; data: TipsDetail } | { kind: 'swap'; data: SwapActivity };

export async function getTransactionPageData(chainId: number, hash: string): Promise<TransactionPageData | null> {
    'use cache';
    cacheLife({ revalidate: 3600 });

    const tips = await runInSafeAsync(() => getTipsTransactionDetail(hash, TipsNotificationType.Tip));
    if (tips) return { kind: 'tips', data: tips };

    const swap = await runInSafeAsync(() => getSwapActivityByHash(hash, chainId, { waitForToken: false }));
    if (swap) return { kind: 'swap', data: swap };

    return null;
}
