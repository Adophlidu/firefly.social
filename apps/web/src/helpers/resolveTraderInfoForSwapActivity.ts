import { resolveTraderIdentity } from '#/helpers/resolveTraderIdentity.js';
import type { SwapActivity } from '#/providers/types/Firefly.js';

export function resolveSwapActivityTraderInfo(activity: SwapActivity) {
    return resolveTraderIdentity(activity.owner, activity.displayInfo);
}
