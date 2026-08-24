import urlcat from 'urlcat';

import { isSwapIntentActivity, type SwapActivityStatusInput } from '#/helpers/resolveSwapActivityStatus.js';

export function resolveTxPageUrl(
    hash: string,
    chainId: number,
    activity?: SwapActivityStatusInput | null,
    knownIntentActivity = false,
) {
    const isIntent = isSwapIntentActivity(activity, knownIntentActivity);
    return urlcat('/tx/:chainId/:hash', {
        hash,
        chainId,
        intent: isIntent ? 'true' : undefined,
    });
}
