import { isLessThan } from '@dimensiondev/web3/numbers';
import { useNavigate } from '@tanstack/react-router';
import { BigNumber } from 'bignumber.js';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { clearBetDepositReturn, rememberBetDepositReturn } from '#/helpers/betDepositReturn.js';
import { useTotalBalance } from '#/hooks/useTotalBalance.js';
import { type TotalPortfolioValue, useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

// Below this balance the swap-based "Fund via Firefly Wallet" flow has nothing to
// swap from, so add-fund entries route straight to QR crypto deposit.
export const MIN_FIREFLY_WALLET_BALANCE_USD = 0.1;

// When the accounts other than the deposit target together hold at least this
// much, add-fund entries open the Transfer page instead: moving existing funds
// in beats depositing from outside.
export const TRANSFER_DEPOSIT_THRESHOLD_USD = 10;

/**
 * Gate used by both add-fund entries: true when the Firefly embedded wallet holds
 * less than MIN_FIREFLY_WALLET_BALANCE_USD (or balance is not yet loaded), so the
 * user goes to QR crypto deposit instead of the swap form.
 */
export function shouldRouteToCryptoDeposit(balance: string | undefined): boolean {
    return isLessThan(balance ?? '0', MIN_FIREFLY_WALLET_BALANCE_USD);
}

/**
 * Resolves the `{ from, to }` Transfer route when accounts other than `target`
 * together hold at least `TRANSFER_DEPOSIT_THRESHOLD_USD` in transferable
 * balance. Explicitly picks the richest non-target account as `from` so
 * `useTransferFlow` never selects `target` itself when `target` is already the
 * user's largest account.
 */
export function resolveTransferDepositRoute(
    withdrawable: TotalPortfolioValue['withdrawable'],
    target: PortfolioAccount,
): { from: PortfolioAccount; to: PortfolioAccount } | null {
    const candidates = (Object.keys(withdrawable) as Array<keyof TotalPortfolioValue['withdrawable']>)
        .filter((account) => account !== target)
        .map((account) => ({ account, value: BigNumber(withdrawable[account] ?? 0) }));
    const sum = candidates.reduce((acc, item) => acc.plus(item.value), BigNumber(0));
    if (!sum.gte(TRANSFER_DEPOSIT_THRESHOLD_USD) || candidates.length === 0) return null;
    const richest = candidates.reduce((best, item) => (item.value.gt(best.value) ? item : best), candidates[0]);
    return { from: richest.account, to: target };
}

/** The order form a deposit started from, with the search params that restore it. */
export interface BetDepositOrigin {
    pathname: string;
    search: Record<string, string>;
}

/**
 * Shared add-fund entry for the bet home "Add Funds" button and the no-account
 * AddFundGuide. Opens QR crypto deposit over bet home when the balance is below
 * MIN_FIREFLY_WALLET_BALANCE_USD, otherwise navigates to the swap-based deposit
 * page. The auto-route is silent: QR deposit telemetry fires only on the explicit
 * QR entry (QR icon / "Deposit via Crypto Address" button).
 *
 * With an `origin` the user comes back to that order form: QR deposit opens over it, and the
 * swap-based page returns to it when the deposit succeeds. Writing the form into the URL first
 * also survives the remount when the deposit creates the predict account.
 */
export function useOpenBetDeposit() {
    const navigate = useNavigate();
    const { data: totalBalance } = useTotalBalance();
    const { withdrawable } = useTotalPortfolioValue();

    return async (origin?: BetDepositOrigin) => {
        const transferRoute = resolveTransferDepositRoute(withdrawable, 'predictions');
        if (transferRoute) {
            // Transfer has no route back to the order form, so nothing may stay remembered.
            clearBetDepositReturn();
            await navigate({ to: '/transfer', search: transferRoute });
            return;
        }
        // A deposit from elsewhere must not land on a form the user left earlier.
        if (!origin) clearBetDepositReturn();
        if (shouldRouteToCryptoDeposit(totalBalance)) {
            if (origin) {
                navigate({
                    to: origin.pathname,
                    search: { ...origin.search, modal: ModalType.DepositViaCrypto },
                    replace: true,
                });
                return;
            }
            navigate({ to: '/bet', search: { modal: ModalType.DepositViaCrypto } });
            return;
        }
        if (origin) {
            await navigate({ to: origin.pathname, search: origin.search, replace: true });
            rememberBetDepositReturn(origin.pathname, origin.search);
        }
        navigate({ to: '/bet/deposit' });
    };
}
