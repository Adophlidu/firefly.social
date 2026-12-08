import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { type PerpsAddress, usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';

import { InvalidPolymarketAccountError } from '#/constants/error.js';
import { useCachedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { usePolymarketBalance } from '#/hooks/usePolymarketBalance.js';
import { useTotalBalance } from '#/hooks/useTotalBalance.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

export interface TotalPortfolioValue {
    /** Sum of all sub-account values, as a decimal string. */
    total: string;
    perAccount: {
        tokens: string;
        predictions: string;
        perps: string;
    };
    /** Transferable/withdrawable USD per account (excludes locked positions and margin in use). */
    withdrawable: {
        tokens: string;
        predictions: string;
        perps: string;
    };
    /** True while any account value is still loading. */
    isLoading: boolean;
    /** Per-account loading, so one slow account does not hold back the others. */
    loading: {
        tokens: boolean;
        predictions: boolean;
        perps: boolean;
    };
    /** Per-account fetch error, so failed requests never masquerade as a $0 balance. */
    hasError: {
        tokens: boolean;
        predictions: boolean;
        perps: boolean;
    };
    /** Accounts not opened yet render a plus affordance instead of a value. */
    activated: {
        tokens: boolean;
        predictions: boolean;
        perps: boolean;
    };
}

const ZERO = '0';

export function useTotalPortfolioValue(): TotalPortfolioValue {
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;

    const { data: tokensBalance, isLoading: isLoadingTokens, isError: isTokensError } = useTotalBalance();
    const {
        data: account,
        isLoading: isLoadingAccount,
        isError: isAccountError,
        error: accountError,
    } = useQuery(getPolymarketAccountQueryOptions());
    const proxyAddress = account?.proxyAddress;
    const {
        availableBalance: predictionsAvailable,
        totalBalance: predictionsBalance,
        isLoading: isLoadingPredictions,
        isError: isPredictionsError,
    } = usePolymarketBalance(proxyAddress);

    const { evmAddress, solanaAddress, isPrivyReady, isLoading: isLoadingAddresses } = useCachedWalletAddresses();
    const {
        accountValue,
        withdrawable: perpsWithdrawable,
        isQueryPending: isLoadingPerps,
        error: perpsError,
    } = usePerpsComputedAccountValue(evmAddress as PerpsAddress | undefined, {
        enabled: perpsEnabled && Boolean(evmAddress),
    });

    const perpsBalance = perpsEnabled && accountValue ? String(accountValue) : ZERO;
    const perAccount = {
        tokens: tokensBalance ?? ZERO,
        predictions: proxyAddress ? predictionsBalance : ZERO,
        perps: perpsBalance,
    };
    const withdrawable = {
        tokens: tokensBalance ?? ZERO,
        predictions: proxyAddress ? predictionsAvailable : ZERO,
        perps: perpsEnabled && perpsWithdrawable ? String(perpsWithdrawable) : ZERO,
    };
    const total = [perAccount.tokens, perAccount.predictions, perAccount.perps].reduce(
        (acc, value) => acc.plus(value ?? 0),
        BigNumber(0),
    );

    const loading = {
        // The token query stays disabled, not loading, until Privy is ready.
        tokens: !isPrivyReady || isLoadingTokens,
        predictions: isLoadingAccount || isLoadingPredictions,
        perps: perpsEnabled && (isLoadingAddresses || (Boolean(evmAddress) && isLoadingPerps)),
    };

    const hasError = {
        tokens: isTokensError,
        predictions: (isAccountError && !(accountError instanceof InvalidPolymarketAccountError)) || isPredictionsError,
        // The value combines several requests: when only the account-mode one fails, a unified
        // account still gets its (often $0) perps-only value, so a defined value is not enough.
        perps:
            perpsEnabled &&
            Boolean(evmAddress) &&
            !isLoadingPerps &&
            (Boolean(perpsError) || accountValue === undefined),
    };

    return {
        total: total.toString(),
        perAccount,
        withdrawable,
        isLoading: loading.tokens || loading.predictions || loading.perps,
        loading,
        hasError,
        activated: {
            // The plus affordance is only for accounts not opened yet —
            // an opened account shows its value ($0) and opens its detail page.
            tokens: Boolean(evmAddress || solanaAddress),
            predictions: Boolean(proxyAddress),
            perps: perpsEnabled && Boolean(accountValue),
        },
    };
}
