import { type PerpsAddress, usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { polygon } from 'viem/chains';

import type { FeeValue } from '#/components/FeeRow.js';
import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { P_USDC_POLYGON_ADDRESS } from '#/constants/ethereum.js';
import { ARBITRUM_CHAIN_ID, arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { closeSnackbar, enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import {
    extractPerpsWithdrawFeeUsd,
    extractPerpsWithdrawMinReceive,
    extractPerpsWithdrawReceive,
    PERPS_WITHDRAW_TRANSFER_GAS_USD,
    resolvePerpsWithdrawSendAmount,
} from '#/helpers/perpsWithdrawFee.js';
import { resolvePerpsWithdrawOutcome } from '#/helpers/perpsWithdrawStatus.js';
import { ARBITRUM_USDC_TRANSFER_TOKEN } from '#/helpers/transfer/accounts/perps.js';
import {
    getDirectTransferLeg,
    getTransferAccountDescriptor,
    isCompositeTransferLeg,
} from '#/helpers/transfer/accounts/registry.js';
import type { TransferAccountLegs, TransferTokenRef } from '#/helpers/transfer/accounts/types.js';
import { readEoaFundingBalance } from '#/helpers/transfer/readEoaFundingBalance.js';
import { resolveEoaDepositToken } from '#/helpers/transfer/resolveEoaDepositToken.js';
import type { TransferReceive } from '#/helpers/transfer/resolveHubReceive.js';
import { useDepositToHyperliquid } from '#/hooks/perps/useDepositToHyperliquid.js';
import { type PerpsWithdrawParams, usePerpsWithdraw } from '#/hooks/perps/usePerpsWithdraw.js';
import type { TransferAccountView, TransferLegsContext, TransferViewContext } from '#/hooks/transfer/accounts/types.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useIsPerpsBlocked } from '#/hooks/useGeoblock.js';
import {
    getPerpsWithdrawQuoteQueryOptions,
    type PerpsWithdrawQuoteInput,
} from '#/queries/firefly/getPerpsWithdrawQuoteQueryOptions.js';
import { refetchPolymarketBalances } from '#/queries/polymarket/refetchPolymarketBalances.js';

/** The direct Perps → Predictions leg: Polygon pUSD into the Predictions wallet the backend looks up. */
const PREDICTIONS_WITHDRAW = {
    destinationChainId: polygon.id,
    destinationCurrency: P_USDC_POLYGON_ADDRESS,
    destination: 'polymarket',
} as const satisfies Omit<PerpsWithdrawQuoteInput, 'amount'>;

/** What a Perps withdraw delivers to the EOA: the destination's funding token on a composite, else Arbitrum USDC. */
function resolvePerpsWithdrawDestination(from: PortfolioAccount, to: PortfolioAccount | null): TransferTokenRef {
    const funding =
        to !== null && isCompositeTransferLeg(from, to) ? getTransferAccountDescriptor(to).eoaFundingToken : undefined;
    return funding ?? ARBITRUM_USDC_TRANSFER_TOKEN;
}

/**
 * The Perps account as the From side: withdraws Arbitrum USDC (Polygon pUSD straight into
 * Predictions), the withdrawable USD is the balance and the Relay quote the fee, and on the direct
 * leg also what arrives. On a composite (Perps → Cards) the withdraw delivers the destination's
 * funding token and the quote's minimum is what the To account receives, as leg B deposits that.
 * The amount is what leaves the account: the withdraw sends it less the Hyperliquid transfer gas.
 * A geoblock blocks every leg with Perps on either side.
 */
export function usePerpsTransferView({
    pair: { from, to },
    amount,
    debouncedAmount,
}: TransferViewContext): TransferAccountView {
    const isFrom = from === 'perps';
    const isDirect = isFrom && Boolean(getDirectTransferLeg(from, to));
    const { evmAddress } = useEmbeddedWalletAddresses();
    const { isBlocked } = useIsPerpsBlocked();

    const { withdrawable, isQueryPending } = usePerpsComputedAccountValue(
        isFrom ? (evmAddress as PerpsAddress | undefined) : undefined,
    );

    // The withdraw delivers the destination's funding token on a composite (BSC USDT for Cards).
    const destination = resolvePerpsWithdrawDestination(from, to);
    const sendAmount = resolvePerpsWithdrawSendAmount(debouncedAmount);
    const { data: quote, isLoading: isQuoteLoading } = useQuery(
        getPerpsWithdrawQuoteQueryOptions(
            isFrom && Number(sendAmount) > 0
                ? isDirect
                    ? { amount: sendAmount, ...PREDICTIONS_WITHDRAW }
                    : {
                          amount: sendAmount,
                          destinationChainId: destination.chainId,
                          destinationCurrency: destination.address,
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

    // The direct leg and a composite show what arrives; a withdraw to the Tokens account keeps the USD value.
    const isComposite = isFrom && isCompositeTransferLeg(from, to);
    const sourceReceive = useMemo<TransferReceive | undefined>(() => {
        if (!(isDirect || isComposite) || !(Number(resolvePerpsWithdrawSendAmount(amount)) > 0)) return undefined;
        if (isQuoteLoading || amount !== debouncedAmount) return 'loading';
        if (isDirect) return extractPerpsWithdrawReceive(quote);
        const minimum = extractPerpsWithdrawMinReceive(quote, destination.decimals);
        // Without a minimum the page falls back to the typed amount's USD value.
        return minimum === null ? undefined : { amount: minimum, symbol: destination.symbol };
    }, [
        amount,
        debouncedAmount,
        destination.decimals,
        destination.symbol,
        isComposite,
        isDirect,
        isQuoteLoading,
        quote,
    ]);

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
        reserveUsd: 0,
        ...(isFrom ? { sendFeeUsd: PERPS_WITHDRAW_TRANSFER_GAS_USD } : {}),
        fee,
        ...(sourceReceive === undefined ? {} : { sourceReceive }),
        routeUnavailable: (from === 'perps' || to === 'perps') && isBlocked,
    };
}

/**
 * The Perps legs: the Relay withdraw to the EOA, the Hyperliquid deposit from it, and the Relay
 * withdraw straight into Predictions. A withdraw leg's amount is what leaves the account, so it
 * sends that less the Hyperliquid transfer gas.
 */
export function usePerpsTransferLegs({
    pair,
    amount,
    fromToken,
    proxyAddress,
    toastId,
    onProgress,
}: TransferLegsContext): TransferAccountLegs {
    const queryClient = useQueryClient();
    const depositToHyperliquid = useDepositToHyperliquid({
        depositToken: resolveEoaDepositToken(pair, fromToken),
        amount,
        toastId,
        settledByCaller: true,
        onProgress,
    });
    const perpsWithdraw = usePerpsWithdraw();
    const { evmAddress } = useEmbeddedWalletAddresses();

    /** Runs one Relay withdraw; a failure closes the caller's toast and says why before it rejects. */
    const withdraw = async (params: Omit<PerpsWithdrawParams, 'onProgress' | 'onDelayed'>) => {
        try {
            const status = await perpsWithdraw.mutateAsync({
                ...params,
                amount: resolvePerpsWithdrawSendAmount(params.amount),
                onProgress,
                // The caller goes home once the leg settles, delayed or not.
                onDelayed: () => {
                    enqueueSuccessMessage(<Trans>Your withdrawal is arriving later than usual.</Trans>);
                },
            });
            return resolvePerpsWithdrawOutcome(status) === 'delayed' ? 'delayed' : 'success';
        } catch (error) {
            closeSnackbar(toastId);
            const { message: userHint, details } = getUserFacingErrorMessage(error);
            enqueueErrorMessage(<Trans>Withdrawal failed.</Trans>, { description: userHint || details });
            throw error;
        }
    };

    return {
        withdrawToEoa: async ({ amount: usd, destination = ARBITRUM_USDC_TRANSFER_TOKEN }) => ({
            status: await withdraw({
                amount: usd,
                destinationChainId: destination.chainId,
                destinationCurrency: destination.address,
            }),
        }),
        transferDirect: async ({ amount: usd, to }) => {
            if (to !== 'predictions') throw new Error(`The perps account has no direct route to ${to}`);
            const status = await withdraw({ amount: usd, ...PREDICTIONS_WITHDRAW });
            onProgress?.('settling');
            await refetchPolymarketBalances(queryClient, proxyAddress);
            return status === 'delayed'
                ? { status }
                : { status, successMessage: t`Your funds are now in your predict wallet.` };
        },
        depositFromEoa: async ({ amount: spend, baseline }) => {
            await depositToHyperliquid.mutateAsync({
                amount: spend,
                ...(baseline === undefined ? {} : { baseline }),
            });
            return {
                status: 'success',
                successMessage: t`Transfer submitted. Funds will appear on Hyperliquid shortly.`,
            };
        },
        readDepositBaseline: () => readEoaFundingBalance(evmAddress, ARBITRUM_USDC_TRANSFER_TOKEN),
        isPending: depositToHyperliquid.isPending || perpsWithdraw.isPending,
    };
}
