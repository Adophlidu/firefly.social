import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';

/** Jira FW-8185: $3 in/out of Predictions, $1 in/out of Perps. */
const MIN_PREDICTIONS_TRANSFER_USD = 3;
const MIN_PERPS_TRANSFER_USD = 1;

/**
 * Minimum transfer amount in USD for a leg: the max of the two sides' rules, so a
 * Predictions↔Perps transfer uses $3 (the stricter side wins). A leg without a
 * destination yet has no rule (submit is blocked by `destination-required` first).
 */
export function resolveTransferMinUsd({ from, to }: TransferPair): number {
    return Math.max(minUsdOfAccount(from), to === null ? 0 : minUsdOfAccount(to));
}

function minUsdOfAccount(account: PortfolioAccount): number {
    switch (account) {
        case 'predictions':
            return MIN_PREDICTIONS_TRANSFER_USD;
        case 'perps':
            return MIN_PERPS_TRANSFER_USD;
        case 'tokens':
            return 0;
    }
}
