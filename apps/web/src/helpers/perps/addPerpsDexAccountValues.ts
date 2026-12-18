import type { PerpsAbstractionMode } from '@dimensiondev/perps-core';
import BigNumber from 'bignumber.js';

/**
 * Adds the account values of the HIP-3 dexes (e.g. `xyz`) to the default-dex based account value.
 *
 * Outside unified and portfolio margin every perp dex keeps its own clearinghouse, so money on
 * `xyz` is missing from the default dex's `marginSummary.accountValue`. Unified and portfolio
 * margin accounts hold that collateral in spot, which the account value already counts, so adding
 * the dexes there would count it twice. Values are added 1:1 whatever the dex's collateral token,
 * which is how Hyperliquid's own `portfolio` perp value totals them.
 */
export function addPerpsDexAccountValues(
    accountValue: string | undefined,
    mode: PerpsAbstractionMode,
    dexAccountValues: Array<string | undefined>,
): string | undefined {
    if (accountValue === undefined) return undefined;
    if (mode === 'UNIFIED_ACCOUNT' || mode === 'PORTFOLIO_MARGIN') return accountValue;

    return dexAccountValues.reduce((total, value) => total.plus(value || '0'), new BigNumber(accountValue)).toFixed();
}
