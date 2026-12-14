import {
    getDirectTransferLeg,
    getTransferAccountDescriptor,
    isCompositeTransferLeg,
} from '#/helpers/transfer/accounts/registry.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';

/** Rounds up to whole cents, tolerating float noise (5.07 * 100 = 507.00000000000006). */
function ceilToCents(usd: number) {
    return Math.ceil(usd * 100 - 1e-6) / 100;
}

/**
 * Minimum transfer amount in USD for a leg: the stricter of the From side's `asSource` and the To
 * side's `asDestination` rule (Jira FW-8185; FW-8222 Q6: $1 in/out of Cards). A composite's leg A
 * delivers the amount minus its fee, so the destination rule applies to what arrives: the minimum
 * grows by `legAFeeUsd` (FW-8277). A leg without a destination yet has no to-side rule (submit is
 * blocked by `destination-required` first). A direct leg has a single floor of its own, on what
 * leaves the source.
 */
export function resolveTransferMinUsd({ from, to }: TransferPair, legAFeeUsd = 0): number {
    const sourceMin = getTransferAccountDescriptor(from).minUsd.asSource;
    if (to === null) return sourceMin;
    const direct = getDirectTransferLeg(from, to);
    if (direct) return direct.minUsd;
    const destinationMin = getTransferAccountDescriptor(to).minUsd.asDestination;
    const deliveredMin =
        isCompositeTransferLeg(from, to) && legAFeeUsd > 0 ? ceilToCents(destinationMin + legAFeeUsd) : destinationMin;
    return Math.max(sourceMin, deliveredMin);
}
