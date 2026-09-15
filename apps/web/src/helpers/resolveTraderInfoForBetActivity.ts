import { resolveTraderIdentity } from '#/helpers/resolveTraderIdentity.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

export function resolveBetActivityTraderInfo(activity: BetsActivity) {
    const walletAddress = activity.proxyWallet || activity.wallet;
    return resolveTraderIdentity(walletAddress, activity.displayInfo);
}
