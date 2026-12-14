import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { type PortfolioAccount, resolveTransferPair } from '#/components/FireflyWallet/accountActions.js';
import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';
import { CARDS_FUNDING_TRANSFER_SEARCH } from '#/helpers/deposit/depositEntry.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

/**
 * Quick-action routing (FW-8185): Deposit/Send pick an account and land on its
 * unified flow; Transfer opens the pair-matrix page pre-filled with the Jira
 * default pair (anchored to the hosting sub-account when opened from one).
 * The Cards account (FW-8222) is funded through Transfer (Tokens → Cards) and sends
 * through the unified Send flow like the other accounts; its Portfolio page opens Transfer as Cards → Tokens
 * anchored on Cards (the user may swap the direction but not leave Cards). Without a
 * Cards account yet, its Deposit lands on the Cards page, whose guard offers Connect.
 */
export function useAccountActions() {
    const navigate = useNavigate();
    const { perAccount } = useTotalPortfolioValue();
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;
    const cardsEnabled = isCardsEnabled();
    const { isReady: isCardsAccountReady } = useRenaissAccount();

    const openDeposit = useCallback(
        (account: PortfolioAccount) => {
            if (account === 'cards') {
                captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_DEPOSIT_CLICK, {});
                if (!isCardsAccountReady) {
                    navigate({ to: '/cards' });
                    return;
                }
                navigate({ to: '/transfer', search: CARDS_FUNDING_TRANSFER_SEARCH });
                return;
            }
            navigate({ to: '/deposit', search: { account } });
        },
        [isCardsAccountReady, navigate],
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
            // Without a Cards account its $0 would win the default destination and land on the Connect guard.
            const cardsInDefault = cardsEnabled && (isCardsAccountReady || anchor === 'cards');
            const { from, to } = resolveTransferPair(perAccount, perpsEnabled, anchor, cardsInDefault);
            // The Cards page only funds or withdraws Cards: its Transfer keeps Cards on one side.
            const anchored = anchor === 'cards' && cardsEnabled ? { anchor } : {};
            navigate({ to: '/transfer', search: { from, to, ...anchored } });
        },
        [cardsEnabled, isCardsAccountReady, navigate, perAccount, perpsEnabled],
    );

    return { openDeposit, openSend, openTransfer };
}
