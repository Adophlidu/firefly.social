import { SwapFromPage } from '@dimensiondev/enums';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { t } from '@lingui/core/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { compact } from 'lodash-es';
import { useCallback, useMemo } from 'react';

import type { FeeValue } from '#/components/FeeRow.js';
import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { ARBITRUM_USDC_TRANSFER_TOKEN, PERPS_USDC_WITHDRAW_TARGET } from '#/helpers/transfer/accounts/perps.js';
import {
    getDirectTransferLeg,
    getTransferAccountDescriptor,
    isCompositeTransferLeg,
} from '#/helpers/transfer/accounts/registry.js';
import type { TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';
import { resolvePredictionsWithdrawToken } from '#/helpers/transfer/predictionsWithdrawToken.js';
import { readEoaFundingBalance } from '#/helpers/transfer/readEoaFundingBalance.js';
import { resolveEoaDepositToken } from '#/helpers/transfer/resolveEoaDepositToken.js';
import type { TransferReceive } from '#/helpers/transfer/resolveHubReceive.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import { useAddFunds } from '#/hooks/bet/useAddFunds.js';
import { pusdTokenFallback } from '#/hooks/bet/useTokenDetail.js';
import type {
    TransferAccountView,
    TransferFromToken,
    TransferLegsContext,
    TransferViewContext,
} from '#/hooks/transfer/accounts/types.js';
import {
    type PolymarketWithdrawTarget,
    usePolymarketWithdrawToWallet,
} from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketWithdrawableAmountQueryOptions } from '#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js';
import { getPolymarketWithdrawSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

function toWithdrawTarget(supported: WithdrawSupportedToken): PolymarketWithdrawTarget {
    return {
        id: supported.token_address,
        chainId: supported.chain_id,
        symbol: supported.token_symbol,
        name: supported.token_name,
        logoUrl: supported.token_icon,
        decimals: supported.token_decimals,
    };
}

/** A whitelist entry as the From token; the withdraw and its fee preview both run on `polymarketTarget`. */
function toFromToken(supported: WithdrawSupportedToken): TransferFromToken {
    const target = toWithdrawTarget(supported);
    return {
        key: `${target.chainId}-${target.id}`,
        symbol: target.symbol,
        name: target.name,
        logoUrl: target.logoUrl,
        chainId: target.chainId,
        polymarketTarget: target,
    };
}

/**
 * The From token of the direct Predictions → Perps leg: the pill shows the pUSD that leaves
 * Predictions (Hypercore has no chain badge), the withdraw targets Perps USDC on Hypercore.
 */
const PERPS_DIRECT_FROM_TOKEN: TransferFromToken = {
    key: 'predictions-perps-direct',
    symbol: pusdTokenFallback.symbol,
    name: pusdTokenFallback.name,
    logoUrl: pusdTokenFallback.logoUrl,
    chainId: pusdTokenFallback.chainId,
    polymarketTarget: PERPS_USDC_WITHDRAW_TARGET,
};

/** The Polymarket proxy wallet: Predictions deposits land in it and withdraws leave from it. */
export function usePolymarketProxyAddress({ from, to }: TransferPair) {
    const { data: account } = useQuery({
        ...getPolymarketAccountQueryOptions(),
        enabled: from === 'predictions' || to === 'predictions',
    });
    return account?.proxyAddress;
}

/**
 * The Predictions account as the From side: the Polymarket withdraw whitelist is the candidate set
 * (picked → remembered → Polygon USDC → Polygon → first), except on the direct leg to Perps, which
 * withdraws to Perps USDC on Hypercore, and on a composite, which locks it to the destination's
 * funding token (BSC USDT for Cards); the withdrawable USD is the balance and the withdraw preview
 * the fee, and on the direct leg also what arrives.
 */
export function usePredictionsTransferView({
    pair: { from, to },
    picked,
    rememberedToken,
    amount,
    debouncedAmount,
    proxyAddress,
}: TransferViewContext): TransferAccountView {
    const navigate = useNavigate();
    const isFrom = from === 'predictions';
    const direct = isFrom ? getDirectTransferLeg(from, to) : undefined;
    const isDirect = Boolean(direct);

    const { data: withdrawWhitelist, isLoading: isWhitelistLoading } = useQuery({
        ...getPolymarketWithdrawSupportedTokensQueryOptions(),
        enabled: isFrom && !isDirect,
    });
    // A composite locks the withdraw to the destination's funding token (BSC USDT for Cards), when
    // the whitelist has it.
    const funding =
        isFrom && isCompositeTransferLeg(from, to) && to !== null
            ? getTransferAccountDescriptor(to).eoaFundingToken
            : undefined;
    const whitelistFunding = useMemo(
        () =>
            funding
                ? withdrawWhitelist?.find(
                      (token) =>
                          token.chain_id === funding.chainId &&
                          isSameEthereumAddress(token.token_address, funding.address),
                  )
                : undefined,
        [funding, withdrawWhitelist],
    );

    const token = useMemo<TransferFromToken | null>(() => {
        if (!isFrom) return null;
        if (isDirect) return PERPS_DIRECT_FROM_TOKEN;
        if (funding) return whitelistFunding ? toFromToken(whitelistFunding) : null;
        const picks: Array<{ address: string; chainId: number }> = compact([
            picked.address && picked.chainId ? { address: picked.address, chainId: picked.chainId } : null,
            rememberedToken
                ? { address: rememberedToken.tokenId, chainId: rememberedToken.chainId }
                : (null as { address: string; chainId: number } | null),
        ]);
        const target = resolvePredictionsWithdrawToken(withdrawWhitelist, picks);
        return target ? toFromToken(target) : null;
    }, [
        funding,
        isDirect,
        isFrom,
        picked.address,
        picked.chainId,
        rememberedToken,
        whitelistFunding,
        withdrawWhitelist,
    ]);

    const { data: withdrawableAmount, isLoading: isWithdrawableLoading } = useQuery({
        ...getPolymarketWithdrawableAmountQueryOptions(proxyAddress),
        enabled: isFrom,
    });

    const { data: withdrawPreview, isLoading: isPreviewLoading } = useQuery({
        queryKey: [
            'transfer-withdraw-preview',
            token?.polymarketTarget?.chainId,
            token?.polymarketTarget?.id,
            debouncedAmount,
        ],
        // The backend rejects a direct withdraw under its minimum; asking anyway only waits out the retries.
        enabled:
            isFrom &&
            Number(debouncedAmount) > 0 &&
            (!direct || Number(debouncedAmount) >= direct.minUsd) &&
            Boolean(token?.polymarketTarget),
        staleTime: 30_000,
        queryFn: async () => {
            const target = token?.polymarketTarget;
            if (!target) return null;
            const raw = (Number(debouncedAmount) * 1_000_000).toFixed(0);
            return getFireflyEndpoint().getPolymarketWithdrawAmount(raw, target.id, target.chainId);
        },
    });

    const fee = useMemo<FeeValue>(() => {
        if (Number(debouncedAmount) <= 0) return 'loading';
        const previewFee = withdrawPreview && 'fee' in withdrawPreview ? Number(withdrawPreview.fee) : null;
        if (previewFee === null || !Number.isFinite(previewFee)) return 'loading';
        return previewFee === 0 ? 'free' : { usd: previewFee };
    }, [debouncedAmount, withdrawPreview]);

    // Only the direct leg shows what arrives (Perps USDC); a withdraw to the Tokens account keeps the USD value.
    const sourceReceive = useMemo<TransferReceive | undefined>(() => {
        if (!isDirect || !(Number(amount) > 0)) return undefined;
        if (isPreviewLoading || amount !== debouncedAmount) return 'loading';
        const received = Number(withdrawPreview?.amount);
        return Number.isFinite(received) && received > 0
            ? { amount: String(received), symbol: PERPS_USDC_WITHDRAW_TARGET.symbol }
            : null;
    }, [amount, debouncedAmount, isDirect, isPreviewLoading, withdrawPreview]);

    // The withdraw can land in any whitelisted token, except on the direct leg and on a composite,
    // which have one target.
    const canPickToken = isFrom && !isDirect && !funding;
    const pickToken = useCallback(() => {
        navigate({
            to: '/swap/select-token',
            search: {
                side: 'pay',
                from: SwapFromPage.Transfer,
                account: 'predictions',
                // Echoed back so the picker roundtrip keeps the pair (search params have no null).
                transferFrom: from,
                ...(to ? { transferTo: to } : {}),
            },
            // Replace, like every other picker entry point (useGoToSelectToken):
            // the return replaces the picker's entry, so a pushed entry would
            // strand this /transfer below the returned one and back would need
            // a second press (the first would revert the picked token).
            replace: true,
        });
    }, [from, navigate, to]);

    return {
        token,
        ...(canPickToken ? { pickToken } : {}),
        isTokenLoading: isWhitelistLoading,
        isAvailableLoading: isWithdrawableLoading,
        availableUsd: Number(withdrawableAmount ?? 0),
        // The Polymarket withdraw fee comes out of the amount, so the whole balance can leave.
        reserveUsd: 0,
        fee,
        ...(sourceReceive === undefined ? {} : { sourceReceive }),
        routeUnavailable: isFrom && !!funding && !whitelistFunding,
    };
}

/**
 * The Predictions legs: the Polymarket withdraw to the EOA, the add-funds deposit from it, and the
 * Polymarket withdraw straight into Perps.
 */
export function usePredictionsTransferLegs({
    pair,
    amount,
    fromToken,
    polymarketTarget,
    proxyAddress,
    toastId,
    onProgress,
}: TransferLegsContext): TransferAccountLegs {
    const queryClient = useQueryClient();
    const addFunds = useAddFunds({
        depositToken: resolveEoaDepositToken(pair, fromToken),
        polymarketAddress: proxyAddress,
        amount,
        toastId,
        settledByCaller: true,
        onProgress,
    });
    const polymarketWithdraw = usePolymarketWithdrawToWallet({
        targetToken: polymarketTarget,
        proxyAddress,
        amount,
        toastId,
        settledByCaller: true,
        onProgress,
    });

    const { evmAddress } = useEmbeddedWalletAddresses();

    return {
        withdrawToEoa: async ({ amount: usd }) => {
            await polymarketWithdraw.mutateAsync({ amount: usd });
            return { status: 'success', successMessage: t`Your funds have been withdrawn to your Firefly wallet.` };
        },
        // The withdraw target is the view's: Perps USDC on Hypercore on this leg.
        transferDirect: async ({ amount: usd, to }) => {
            if (to !== 'perps') throw new Error(`The predictions account has no direct route to ${to}`);
            await polymarketWithdraw.mutateAsync({ amount: usd });
            await invalidatePerpsQueries(queryClient);
            return { status: 'success' };
        },
        depositFromEoa: async ({ amount: spend, baseline }) => {
            await addFunds.mutateAsync({ amount: spend, ...(baseline === undefined ? {} : { baseline }) });
            return { status: 'success', successMessage: t`Your funds are now in your predict wallet.` };
        },
        readDepositBaseline: () => readEoaFundingBalance(evmAddress, ARBITRUM_USDC_TRANSFER_TOKEN),
        isPending: addFunds.isPending || polymarketWithdraw.isPending,
    };
}
