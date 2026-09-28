import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import {
    type PortfolioAccount,
    resolveAccountSendRoute,
    resolveTransferPair,
} from '#/components/FireflyWallet/accountActions.js';
import { useOpenBetDeposit } from '#/hooks/bet/useOpenBetDeposit.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

/**
 * Quick-action routing (FW-8181 v1): deposit/send pick an account and land on
 * that account's existing flow; transfer follows the Jira default pair. The
 * unified pages are FW-8185.
 */
export function useAccountActions(openTokensDeposit?: () => void) {
    const navigate = useNavigate();
    const openBetDeposit = useOpenBetDeposit();
    const { perAccount } = useTotalPortfolioValue();
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;

    const openDeposit = useCallback(
        (account: PortfolioAccount) => {
            switch (account) {
                case 'tokens':
                    openTokensDeposit?.();
                    return;
                case 'predictions':
                    openBetDeposit();
                    return;
                case 'perps':
                    navigate({ to: '/perps/deposit' });
                    return;
                default:
                    return;
            }
        },
        [navigate, openBetDeposit, openTokensDeposit],
    );

    const openSend = useCallback(
        (account: PortfolioAccount) => {
            navigate({ to: resolveAccountSendRoute(account) });
        },
        [navigate],
    );

    const openTransfer = useCallback(
        (anchor?: PortfolioAccount) => {
            const { from, to } = resolveTransferPair(perAccount, perpsEnabled, anchor);
            // Route to the destination's add-funds flow; withdrawing back to the
            // tokens wallet covers the reverse direction.
            switch (to) {
                case 'predictions':
                    openBetDeposit();
                    return;
                case 'perps':
                    navigate({ to: '/perps/deposit' });
                    return;
                case 'tokens':
                    navigate({ to: from === 'predictions' ? '/bet/withdraw' : '/perps/withdraw' });
                    return;
                default:
                    return;
            }
        },
        [navigate, openBetDeposit, perAccount, perpsEnabled],
    );

    return { openDeposit, openSend, openTransfer };
}
