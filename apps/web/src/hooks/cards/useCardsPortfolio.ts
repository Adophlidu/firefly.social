import { formatUsd, USD_PLACEHOLDER } from '@dimensiondev/renaiss/formatUsdCents';

import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useRenaissPortfolioValue } from '#/hooks/cards/useRenaissPortfolioValue.js';

/**
 * Header metrics of the signed-in account (see `useRenaissPortfolioValue` for the formula). Texts
 * are `$0` once the account query says there is no Renaiss account yet (as the wallet's Cards chip),
 * and `$--` while signed out, loading or on error.
 */
export function useCardsPortfolio() {
    const { account, accountAddress, isLoading: isAccountLoading, isSuccess: isAccountResolved } = useRenaissAccount();
    const { cash, portfolio, isLoading: isValueLoading } = useRenaissPortfolioValue(accountAddress);

    const isLoading = isAccountLoading || isValueLoading;
    const hasNoAccount = isAccountResolved && !accountAddress;
    const toText = (value: typeof cash) => {
        if (hasNoAccount) return formatUsd(0);
        return isLoading || !value ? USD_PLACEHOLDER : formatUsd(value);
    };

    return {
        account,
        accountAddress,
        isLoading,
        cash,
        portfolio,
        cashText: toText(cash),
        portfolioText: toText(portfolio),
    };
}
