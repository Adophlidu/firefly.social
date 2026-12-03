import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { shouldRouteToCryptoDeposit } from '#/hooks/bet/useOpenBetDeposit.js';
import { useTotalBalance } from '#/hooks/useTotalBalance.js';

/**
 * Shared add-fund entry for Perps funding triggers (order form "Deposit to trade"
 * and PerpsFundingGuide "Fund via Firefly Wallet"). Routes straight to the crypto
 * QR deposit flow when the Firefly wallet holds less than MIN_FIREFLY_WALLET_BALANCE_USD
 * so $0 accounts never hit a disabled swap form. The auto-route is silent:
 * PERPS_DEPOSIT_VIA_CRYPTO_CLICK fires only on explicit QR entries.
 */
export function useOpenPerpsDeposit() {
    const navigate = useNavigate();
    const { data: totalBalance } = useTotalBalance();

    return useCallback(
        async (perpsAddress?: string | null) => {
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
        [navigate, totalBalance],
    );
}
