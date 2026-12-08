import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { resolveTransferDepositRoute, shouldRouteToCryptoDeposit } from '#/hooks/bet/useOpenBetDeposit.js';
import { useTotalBalance } from '#/hooks/useTotalBalance.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

/**
 * Shared add-fund entry for Perps funding triggers (order form "Deposit to trade"
 * and PerpsFundingGuide "Deposit Now"). Routes to the Transfer page when the other
 * accounts together hold ≥ TRANSFER_DEPOSIT_THRESHOLD_USD in transferable balance,
 * and straight to the crypto QR deposit flow when the Firefly wallet holds less
 * than MIN_FIREFLY_WALLET_BALANCE_USD so $0 accounts never hit a disabled swap
 * form. The auto-routes are silent: PERPS_DEPOSIT_VIA_CRYPTO_CLICK fires only on
 * explicit QR entries.
 */
export function useOpenPerpsDeposit() {
    const navigate = useNavigate();
    const { data: totalBalance } = useTotalBalance();
    const { withdrawable } = useTotalPortfolioValue();

    return useCallback(
        async (perpsAddress?: string | null) => {
            const transferRoute = resolveTransferDepositRoute(withdrawable, 'perps');
            if (transferRoute) {
                await navigate({ to: '/transfer', search: transferRoute });
                return;
            }
            if (shouldRouteToCryptoDeposit(totalBalance)) {
                await navigate({ to: '/deposit', search: { account: 'perps' } });
                return;
            }

            try {
                if (perpsAddress) {
                    await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_ADD_FUNDS_OPEN_SUCCESS, {
                        firefly_wallet_address: perpsAddress,
                    });
                }
            } finally {
                await navigate({ to: '/perps/deposit' });
            }
        },
        [navigate, totalBalance, withdrawable],
    );
}
