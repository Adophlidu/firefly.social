import { SwapAccessPath } from '@dimensiondev/enums';
import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { multipliedBy } from '@dimensiondev/web3/numbers';
import { isNativeTokenOrSameAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { Address } from 'viem';

import { closeSnackbar, enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { optimisticAddBalance } from '#/helpers/polymarketBalanceCache.js';
import { uploadSwapTx } from '#/helpers/swap/uploadSwapTx.js';
import type { TransferProgressReporter } from '#/helpers/transfer/progress.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useAddFundsWithPolUsdc } from '#/hooks/bet/useAddFundsWithPolUsdc.js';
import { pusdTokenFallback } from '#/hooks/bet/useTokenDetail.js';
import { useSwapExecuteCore } from '#/hooks/swap/useSwapExecuteCore.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketProfileListQueryOptions } from '#/queries/firefly/getPolymarketProfileListQueryOptions.js';
import { getPolymarketUserValueQueryOptions } from '#/queries/polymarket/getPolymarketUserValueQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { store } from '#/store/index.js';

interface Options {
    depositToken?: SwapToken;
    polymarketAddress?: string;
    amount: string;
    toastId: string;
    onSettled?: () => void;
    /** Where success lands; the bet deposit flow keeps its default /bet. */
    successPath?: string;
    /** Leg B of a composite skips its success toast and navigation — the executor owns both. */
    compositeLegB?: boolean;
    /** The Transfer page reports each phase on its own toast; without it the hook toasts as before. */
    onProgress?: TransferProgressReporter;
}

export function useAddFunds(options: Options) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { evmAddress, solanaAddress, isPrivyReady } = useEmbeddedWalletAddresses();
    const [, addFundsWithPolUsdc] = useAddFundsWithPolUsdc(options);

    const { depositToken, polymarketAddress, amount, toastId, onSettled, successPath, compositeLegB, onProgress } =
        options;
    const walletAddress = !depositToken ? null : isSolanaChain(depositToken.chainId) ? solanaAddress : evmAddress;
    const { execute: addFundsWithSwap } = useSwapExecuteCore({
        fromToken: depositToken ?? null,
        toToken: pusdTokenFallback,
        fromAmount: amount,
        fromChainId: depositToken?.chainId ?? null,
        walletAddress,
        slippage: 'auto',
        toChainId: pusdTokenFallback.chainId,
        recipientAddress: polymarketAddress ?? null,
        isPrivyReady,
        accessPath: SwapAccessPath.WalletGUI,
        freeGasTxType: FreeGasTxType.PolymarketDeposit,
        throwError: true,
        onStepChange: () => {},
        onFromAmountChange: () => {},
        onSubmitted: onProgress ? () => onProgress('confirming') : undefined,
        onSuccess: async ({ toastId: innerToastId, endpoint, chainId, hash, isCrossChain }) => {
            closeSnackbar(innerToastId);
            await uploadSwapTx(endpoint, chainId, hash, isCrossChain);
        },
    });

    return useMutation({
        mutationFn: () =>
            withSkipPinCodeCheck(async () => {
                store.set(showEmbeddedWalletUIAtom, false);

                if (!walletAddress || !isPrivyReady) {
                    throw new Error('Wallet not ready');
                }
                if (!depositToken) {
                    throw new Error('Deposit token not ready');
                }
                if (!polymarketAddress) {
                    throw new Error('Polymarket address not ready');
                }

                if (
                    depositToken.chainId === pusdTokenFallback.chainId &&
                    isNativeTokenOrSameAddress(depositToken.address, pusdTokenFallback.address)
                ) {
                    await addFundsWithPolUsdc();
                } else {
                    await addFundsWithSwap();
                }

                return polymarketAddress as Address;
            }),
        async onSuccess(proxyAddress) {
            store.set(showEmbeddedWalletUIAtom, true);
            optimisticAddBalance(queryClient, proxyAddress, multipliedBy(amount, depositToken?.price ?? 0));
            onProgress?.('settling');

            try {
                await retry(
                    async () => {
                        try {
                            const result = await queryClient.fetchQuery({
                                ...getPolymarketAccountQueryOptions(),
                                staleTime: 0,
                            });
                            if (!result?.proxyAddress) {
                                throw new InvalidResultError();
                            }

                            return result.proxyAddress;
                        } catch {
                            throw new InvalidResultError();
                        }
                    },
                    { times: 10, interval: 1000 },
                );
            } catch {}

            await Promise.all([
                queryClient.refetchQueries({
                    queryKey: getPolymarketAccountQueryOptions().queryKey,
                    exact: true,
                    type: 'all',
                }),
                queryClient.refetchQueries({
                    queryKey: getPolymarketProfileListQueryOptions(proxyAddress, true).queryKey,
                }),
                // Prefix-wide: the deposit spends EOA tokens too, so every wallet token
                // list must go stale — not just the proxy's USDC row (FW-8277).
                queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] }),
                queryClient.refetchQueries({ queryKey: ['polymarket-balance'] }),
                queryClient.refetchQueries({
                    queryKey: getPolymarketUserValueQueryOptions(proxyAddress).queryKey,
                    exact: true,
                    type: 'all',
                }),
            ]);
            closeSnackbar(toastId);
            if (compositeLegB) return;
            enqueueSuccessMessage(<Trans>Your funds are now in your predict wallet.</Trans>);
            navigate({ to: successPath ?? '/bet' });
        },
        onError(error: unknown) {
            store.set(showEmbeddedWalletUIAtom, true);
            closeSnackbar(toastId);
            const { message: userHint, details } = getUserFacingErrorMessage(error);
            enqueueErrorMessage(<Trans>Failed to add funds.</Trans>, { description: userHint || details });
        },
        onSettled,
    });
}
