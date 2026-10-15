import { type PerpsAddress, usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { FeeValue } from '#/components/FeeRow.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS, arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import {
    closeSnackbar,
    enqueueErrorMessage,
    enqueueLoadingMessage,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { extractPerpsWithdrawFeeUsd } from '#/helpers/perpsWithdrawFee.js';
import { ARBITRUM_USDC_TRANSFER_TOKEN } from '#/helpers/transfer/accounts/perps.js';
import { isCompositeTransferLeg } from '#/helpers/transfer/accounts/registry.js';
import type { TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';
import { readTokenBalance } from '#/helpers/transfer/clampAmountToDelivered.js';
import { resolveEoaDepositToken } from '#/helpers/transfer/resolveEoaDepositToken.js';
import { runFundHookLeg } from '#/helpers/transfer/runFundHookLeg.js';
import { useDepositToHyperliquid } from '#/hooks/perps/useDepositToHyperliquid.js';
import { usePerpsWithdraw } from '#/hooks/perps/usePerpsWithdraw.js';
import type { TransferAccountView, TransferLegsContext, TransferViewContext } from '#/hooks/transfer/accounts/types.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useIsPerpsBlocked } from '#/hooks/useGeoblock.js';
import { getPerpsWithdrawQuoteQueryOptions } from '#/queries/firefly/getPerpsWithdrawQuoteQueryOptions.js';

/**
 * The Perps account as the From side: withdraws Arbitrum USDC, the withdrawable USD is the balance
 * and the Relay quote the fee. A geoblock blocks every leg with Perps on either side.
 */
export function usePerpsTransferView({
    pair: { from, to },
    debouncedAmount,
}: TransferViewContext): TransferAccountView {
    const isFrom = from === 'perps';
    const { evmAddress } = useEmbeddedWalletAddresses();
    const { isBlocked } = useIsPerpsBlocked();

    const { withdrawable, isQueryPending } = usePerpsComputedAccountValue(
        isFrom ? (evmAddress as PerpsAddress | undefined) : undefined,
    );

    const { data: quote, isLoading: isQuoteLoading } = useQuery(
        getPerpsWithdrawQuoteQueryOptions(
            isFrom && Number(debouncedAmount) > 0
                ? {
                      amount: debouncedAmount,
                      destinationChainId: ARBITRUM_CHAIN_ID,
                      destinationCurrency: ARBITRUM_USDC_ADDRESS,
                  }
                : null,
        ),
    );

    const fee = useMemo<FeeValue>(() => {
        if (isQuoteLoading || !quote) return 'loading';
        const usd = extractPerpsWithdrawFeeUsd(quote);
        if (usd === null) return 'loading';
        return usd === 0 ? 'free' : { usd };
    }, [isQuoteLoading, quote]);

    return {
        token: isFrom
            ? {
                  key: `perps-usdc`,
                  symbol: arbUsdcTokenFallback.symbol,
                  name: arbUsdcTokenFallback.name,
                  logoUrl: arbUsdcTokenFallback.logoURI,
                  chainId: ARBITRUM_CHAIN_ID,
              }
            : null,
        isTokenLoading: false,
        isAvailableLoading: isQueryPending,
        availableUsd: Number(withdrawable ?? 0),
        fee,
        routeUnavailable: (from === 'perps' || to === 'perps') && isBlocked,
    };
}

/** The Perps legs: the Relay withdraw to the EOA and the Hyperliquid deposit from it. */
export function usePerpsTransferLegs({
    pair,
    amount,
    fromToken,
    toastId,
    successPath,
}: TransferLegsContext): TransferAccountLegs {
    const depositToHyperliquid = useDepositToHyperliquid({
        depositToken: resolveEoaDepositToken(pair, fromToken),
        amount,
        toastId,
        successPath,
        // In a composite the executor owns the outcome: leg B stays quiet on success.
        compositeLegB: isCompositeTransferLeg(pair.from, pair.to),
    });
    const perpsWithdraw = usePerpsWithdraw();
    const { evmAddress } = useEmbeddedWalletAddresses();

    return {
        withdrawToEoa: async ({ amount: usd, destination = ARBITRUM_USDC_TRANSFER_TOKEN, role }) => {
            // A single leg toasts its progress like the Polymarket withdraw does; leg A of a composite stays quiet.
            if (role === 'single') {
                enqueueLoadingMessage(<Trans>Withdrawing funds to your Firefly wallet...</Trans>, {
                    toastId,
                    dismissible: true,
                });
            }

            try {
                const status = await perpsWithdraw.mutateAsync({
                    amount: usd,
                    destinationChainId: destination.chainId,
                    destinationCurrency: destination.address,
                    // The executor goes home once the leg settles, delayed or not.
                    onDelayed: () => {
                        enqueueSuccessMessage(<Trans>Your withdrawal is arriving later than usual.</Trans>);
                    },
                });
                if (role === 'single') closeSnackbar(toastId);
                return { status: status.status === 'delayed' ? 'delayed' : 'success' };
            } catch (error) {
                // Leg A of a composite reports its own failure too: no money moved.
                if (role === 'single') closeSnackbar(toastId);
                const { message: userHint, details } = getUserFacingErrorMessage(error);
                enqueueErrorMessage(<Trans>Withdrawal failed.</Trans>, { description: userHint || details });
                throw error;
            }
        },
        depositFromEoa: ({ role, onSuccess, baseline }) =>
            runFundHookLeg(depositToHyperliquid, role, onSuccess, baseline === undefined ? undefined : { baseline }),
        readDepositBaseline: async () => {
            if (!evmAddress) throw new Error('Wallet not ready');
            return readTokenBalance({
                walletAddress: evmAddress,
                tokenAddress: ARBITRUM_USDC_ADDRESS,
                chainId: ARBITRUM_CHAIN_ID,
            });
        },
        isPending: depositToHyperliquid.isPending || perpsWithdraw.isPending,
    };
}
