import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';

/**
 * Minimum transfer amount in USD for a leg: the max of the two sides' rules (Jira FW-8185: $3 in/out
 * of Predictions, $1 in/out of Perps), so a Predictions↔Perps transfer uses $3 (the stricter side
 * wins). A leg without a destination yet has no rule (submit is blocked by `destination-required`
 * first).
 */
export function resolveTransferMinUsd({ from, to }: TransferPair): number {
    return Math.max(
        getTransferAccountDescriptor(from).minUsd,
        to === null ? 0 : getTransferAccountDescriptor(to).minUsd,
    );
}
