import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { type PerpsAddress, usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';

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
    /** True while any account value is still loading. */
    isLoading: boolean;
    /** Accounts with no activation/funds yet render a plus affordance instead of a value. */
    activated: {
        tokens: boolean;
        predictions: boolean;
        perps: boolean;
    };
}

const ZERO = '0';

export function useTotalPortfolioValue(): TotalPortfolioValue {
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;

    const { data: tokensBalance, isLoading: isLoadingTokens } = useTotalBalance();
    const { data: account, isLoading: isLoadingAccount } = useQuery(getPolymarketAccountQueryOptions());
    const proxyAddress = account?.proxyAddress;
    const { totalBalance: predictionsBalance, isLoading: isLoadingPredictions } = usePolymarketBalance(proxyAddress);

    const { evmAddress, solanaAddress, isLoading: isLoadingAddresses } = useCachedWalletAddresses();
    const { accountValue, isQueryPending: isLoadingPerps } = usePerpsComputedAccountValue(
        evmAddress as PerpsAddress | undefined,
        { enabled: perpsEnabled && Boolean(evmAddress) },
    );

    const perpsBalance = perpsEnabled && accountValue ? String(accountValue) : ZERO;
    const perAccount = {
        tokens: tokensBalance ?? ZERO,
        predictions: proxyAddress ? predictionsBalance : ZERO,
        perps: perpsBalance,
    };
    const total = [perAccount.tokens, perAccount.predictions, perAccount.perps].reduce(
        (acc, value) => acc.plus(value ?? 0),
        BigNumber(0),
    );

    return {
        total: total.toString(),
        perAccount,
        isLoading:
            isLoadingTokens ||
            isLoadingAccount ||
            isLoadingPredictions ||
            isLoadingAddresses ||
            (perpsEnabled && Boolean(evmAddress) && isLoadingPerps),
        activated: {
            // Jira: the plus affordance covers "not activated OR no funds", so
            // every account is funds-aware, not just perps.
            tokens: Boolean(evmAddress || solanaAddress) && Number(perAccount.tokens) > 0,
            predictions: Boolean(proxyAddress) && Number(perAccount.predictions) > 0,
            perps: perpsEnabled && Boolean(accountValue) && Number(accountValue) > 0,
        },
    };
}
