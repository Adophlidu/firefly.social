import { resolveTraderIdentity } from '#/helpers/resolveTraderIdentity.js';
import type { PerpsActivity } from '#/providers/types/Firefly.js';

export function resolvePerpsActivityTraderInfo(activity: PerpsActivity) {
    const walletAddress = activity.wallet || activity.owner;
    return resolveTraderIdentity(walletAddress, activity.displayInfo);
}
