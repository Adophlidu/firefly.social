import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { type PortfolioAccount, resolveTransferPair } from '#/components/FireflyWallet/accountActions.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

/**
 * Quick-action routing (FW-8185): Deposit/Send pick an account and land on its
 * unified flow; Transfer opens the pair-matrix page pre-filled with the Jira
 * default pair (anchored to the hosting sub-account when opened from one).
 */
export function useAccountActions() {
    const navigate = useNavigate();
    const { perAccount } = useTotalPortfolioValue();
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;

    const openDeposit = useCallback(
        (account: PortfolioAccount) => {
            navigate({ to: '/deposit', search: { account } });
        },
        [navigate],
    );

    const openSend = useCallback(
        (account: PortfolioAccount) => {
            navigate({
                to: '/send/tokens',
                search: account === 'tokens' ? undefined : { account },
            });
        },
        [navigate],
    );

    const openTransfer = useCallback(
        (anchor?: PortfolioAccount) => {
            const { from, to } = resolveTransferPair(perAccount, perpsEnabled, anchor);
            navigate({ to: '/transfer', search: { from, to } });
        },
        [navigate, perAccount, perpsEnabled],
    );

    return { openDeposit, openSend, openTransfer };
}
