import { SwapFromPage } from '@dimensiondev/enums';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { t } from '@lingui/core/macro';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { compact } from 'lodash-es';
import { useCallback, useMemo } from 'react';

import type { FeeValue } from '#/components/FeeRow.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { ARBITRUM_USDC_TRANSFER_TOKEN } from '#/helpers/transfer/accounts/perps.js';
import type { TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';
import { resolvePredictionsWithdrawToken } from '#/helpers/transfer/predictionsWithdrawToken.js';
import { readEoaFundingBalance } from '#/helpers/transfer/readEoaFundingBalance.js';
import { resolveEoaDepositToken } from '#/helpers/transfer/resolveEoaDepositToken.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import { useAddFunds } from '#/hooks/bet/useAddFunds.js';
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
 * (picked → remembered → Polygon USDC → Polygon → first), locked to Arbitrum USDC for the Perps
 * bridge leg; the withdrawable USD is the balance and the withdraw preview the fee.
 */
export function usePredictionsTransferView({
    pair: { from, to },
    picked,
    rememberedToken,
    debouncedAmount,
    proxyAddress,
}: TransferViewContext): TransferAccountView {
    const navigate = useNavigate();
    const isFrom = from === 'predictions';

    const { data: withdrawWhitelist, isLoading: isWhitelistLoading } = useQuery({
        ...getPolymarketWithdrawSupportedTokensQueryOptions(),
        enabled: isFrom,
    });
    const whitelistArbUsdc = useMemo(
        () =>
            withdrawWhitelist?.find(
                (token) =>
                    token.chain_id === ARBITRUM_CHAIN_ID &&
                    isSameEthereumAddress(token.token_address, ARBITRUM_USDC_ADDRESS),
            ),
        [withdrawWhitelist],
    );

    const token = useMemo<TransferFromToken | null>(() => {
        if (!isFrom) return null;
        // The Perps bridge leg locks the withdraw to Arbitrum USDC.
        if (to === 'perps') {
            return whitelistArbUsdc ? toFromToken(whitelistArbUsdc) : null;
        }
        const picks: Array<{ address: string; chainId: number }> = compact([
            picked.address && picked.chainId ? { address: picked.address, chainId: picked.chainId } : null,
            rememberedToken
                ? { address: rememberedToken.tokenId, chainId: rememberedToken.chainId }
                : (null as { address: string; chainId: number } | null),
        ]);
        const target = resolvePredictionsWithdrawToken(withdrawWhitelist, picks);
        return target ? toFromToken(target) : null;
    }, [isFrom, picked.address, picked.chainId, rememberedToken, to, whitelistArbUsdc, withdrawWhitelist]);

    const { data: withdrawableAmount, isLoading: isWithdrawableLoading } = useQuery({
        ...getPolymarketWithdrawableAmountQueryOptions(proxyAddress),
        enabled: isFrom,
    });

    const { data: withdrawPreview } = useQuery({
        queryKey: [
            'transfer-withdraw-preview',
            token?.polymarketTarget?.chainId,
            token?.polymarketTarget?.id,
            debouncedAmount,
        ],
        enabled: isFrom && Number(debouncedAmount) > 0 && Boolean(token?.polymarketTarget),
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

    // The withdraw can land in any whitelisted token, except toward Perps, which only takes Arbitrum USDC.
    const canPickToken = isFrom && to !== 'perps';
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
        fee,
        routeUnavailable: isFrom && to === 'perps' && !whitelistArbUsdc,
    };
}

/** The Predictions legs: the Polymarket withdraw to the EOA and the add-funds deposit from it. */
export function usePredictionsTransferLegs({
    pair,
    amount,
    fromToken,
    polymarketTarget,
    proxyAddress,
    toastId,
    onProgress,
}: TransferLegsContext): TransferAccountLegs {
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
        depositFromEoa: async ({ amount: spend, baseline }) => {
            await addFunds.mutateAsync({ amount: spend, ...(baseline === undefined ? {} : { baseline }) });
            return { status: 'success', successMessage: t`Your funds are now in your predict wallet.` };
        },
        readDepositBaseline: () => readEoaFundingBalance(evmAddress, ARBITRUM_USDC_TRANSFER_TOKEN),
        isPending: addFunds.isPending || polymarketWithdraw.isPending,
    };
}
