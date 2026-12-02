import { type PerpsAddress, usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { useQuery } from '@tanstack/react-query';

import {
    extractPerpsWithdrawFeeUsd,
    PERPS_WITHDRAW_TRANSFER_GAS_USD,
    resolvePerpsWithdrawSendAmount,
} from '#/helpers/perpsWithdrawFee.js';
import { perpsTransferAccount } from '#/helpers/transfer/accounts/perps.js';
import { predictionsTransferAccount } from '#/helpers/transfer/accounts/predictions.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { Token } from '#/providers/types/Transfer.js';
import { getPerpsWithdrawQuoteQueryOptions } from '#/queries/firefly/getPerpsWithdrawQuoteQueryOptions.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketWithdrawableAmountQueryOptions } from '#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export interface SendWithdrawQuote {
    /** The account's spendable USD (its withdrawable balance). */
    availableUsd: number | null;
    isLoading: boolean;
    /** Leg-A service fee in USD; null while the per-amount quote is loading or errored. */
    feeUsd: number | null;
    /**
     * USD the withdraw takes out of the amount before it sends (perps: the Hyperliquid transfer gas):
     * the amount is what leaves the account.
     */
    sendFeeUsd: number;
    /**
     * Predictions: the token units the withdraw is expected to deliver (the authoritative
     * leg-B size). Perps has no client-side amount-out — leg B sizes from the delivered delta.
     */
    expectedAmount: string | null;
    /** The account's own USD floor for a send, on the amount. */
    minUsd: number;
}

/**
 * The From side of the composite amount page (FW-8185 §4): Predictions reads the
 * Polymarket proxy's withdrawable USD and previews its withdraw (fee + expected
 * delivery); Perps reads the computed account value and quotes the Relay withdraw
 * to the picked token.
 */
export function useSendWithdrawQuote({
    account,
    token,
    debouncedAmount,
}: {
    account: 'predictions' | 'perps';
    token: Token | null;
    debouncedAmount: string;
}): SendWithdrawQuote {
    const { evmAddress } = useEmbeddedWalletAddresses();
    const isPredictions = account === 'predictions';

    const { data: polymarketAccount } = useQuery({
        ...getPolymarketAccountQueryOptions(),
        enabled: isPredictions,
    });
    const proxyAddress = polymarketAccount?.proxyAddress;

    const { data: withdrawableAmount, isLoading: isWithdrawableLoading } = useQuery({
        ...getPolymarketWithdrawableAmountQueryOptions(proxyAddress),
        enabled: isPredictions && Boolean(proxyAddress),
    });

    const { data: withdrawPreview, isLoading: isPreviewLoading } = useQuery({
        queryKey: ['send-withdraw-preview', token?.chainId, token?.id, debouncedAmount],
        enabled: isPredictions && Number(debouncedAmount) > 0 && Boolean(token),
        staleTime: 30_000,
        queryFn: async () => {
            if (!token) return null;
            const raw = (Number(debouncedAmount) * 1_000_000).toFixed(0);
            return getFireflyEndpoint().getPolymarketWithdrawAmount(raw, String(token.id), token.chainId);
        },
    });

    const { withdrawable: perpsWithdrawable, isQueryPending: isPerpsValuePending } = usePerpsComputedAccountValue(
        account === 'perps' ? (evmAddress as PerpsAddress | undefined) : undefined,
    );

    const perpsSendAmount = resolvePerpsWithdrawSendAmount(debouncedAmount);
    const { data: perpsQuote, isLoading: isPerpsQuoteLoading } = useQuery(
        getPerpsWithdrawQuoteQueryOptions(
            account === 'perps' && Number(perpsSendAmount) > 0 && token
                ? { amount: perpsSendAmount, destinationChainId: token.chainId, destinationCurrency: String(token.id) }
                : null,
        ),
    );

    if (isPredictions) {
        const feeUsd =
            withdrawPreview && Number.isFinite(Number(withdrawPreview.fee)) ? Number(withdrawPreview.fee) : null;
        return {
            availableUsd: withdrawableAmount === undefined ? null : Number(withdrawableAmount),
            isLoading: isWithdrawableLoading || (Number(debouncedAmount) > 0 && isPreviewLoading),
            feeUsd,
            sendFeeUsd: 0,
            expectedAmount: withdrawPreview ? String(withdrawPreview.amount) : null,
            minUsd: predictionsTransferAccount.minUsd.asSource,
        };
    }

    return {
        availableUsd: perpsWithdrawable === null || perpsWithdrawable === undefined ? null : Number(perpsWithdrawable),
        isLoading: isPerpsValuePending || (Number(perpsSendAmount) > 0 && isPerpsQuoteLoading),
        feeUsd: extractPerpsWithdrawFeeUsd(perpsQuote),
        sendFeeUsd: PERPS_WITHDRAW_TRANSFER_GAS_USD,
        expectedAmount: null,
        minUsd: perpsTransferAccount.minUsd.asSource + PERPS_WITHDRAW_TRANSFER_GAS_USD,
    };
}
