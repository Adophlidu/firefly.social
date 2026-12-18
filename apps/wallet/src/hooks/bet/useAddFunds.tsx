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

import { FundsNotArrivedError } from '#/constants/error.js';
import {
    closeSnackbar,
    enqueueErrorMessage,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { optimisticAddBalance } from '#/helpers/polymarketBalanceCache.js';
import { uploadSwapTx } from '#/helpers/swap/uploadSwapTx.js';
import { clampAmountToDelivered } from '#/helpers/transfer/clampAmountToDelivered.js';
import type { TransferProgressReporter } from '#/helpers/transfer/progress.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useAddFundsWithPolUsdc } from '#/hooks/bet/useAddFundsWithPolUsdc.js';
import { pusdTokenFallback } from '#/hooks/bet/useTokenDetail.js';
import { useSwapExecuteCore } from '#/hooks/swap/useSwapExecuteCore.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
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
    /**
     * The caller awaits the mutation and owns what follows a success (the toast and where it lands),
     * as the Transfer executor does; the hook still refreshes the balances and reports its failure.
     */
    settledByCaller?: boolean;
    /** The Transfer page reports each phase on its own toast; without it the hook toasts as before. */
    onProgress?: TransferProgressReporter;
}

interface AddFundsVariables {
    /** Deposit this amount instead of the rendered one: a Transfer leg spends the amount it is called with. */
    amount?: string;
    /** Composite leg B: the EOA's balance of the deposit token before leg A ran. */
    baseline?: bigint;
}

export function useAddFunds(options: Options) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { evmAddress, solanaAddress, isPrivyReady } = useEmbeddedWalletAddresses();
    const [, addFundsWithPolUsdc] = useAddFundsWithPolUsdc(options);

    const { depositToken, polymarketAddress, amount, toastId, onSettled, successPath, settledByCaller, onProgress } =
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
        mutationFn: (variables: AddFundsVariables | void) =>
            withSkipPinCodeCheck(async () => {
                let spendAmount = variables?.amount ?? amount;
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

                // A composite's leg A delivers the typed amount minus the bridge fee, so leg B
                // deposits what actually arrived: the typed amount would overdraw the EOA and
                // fail the swap, stranding the funds in the Tokens account (FW-8277).
                if (variables?.baseline !== undefined) {
                    onProgress?.('checking-delivery');
                    spendAmount = await clampAmountToDelivered({
                        walletAddress,
                        tokenAddress: depositToken.address,
                        chainId: depositToken.chainId,
                        decimals: depositToken.decimals,
                        amount: spendAmount,
                        baseline: variables.baseline,
                    });
                }

                if (
                    depositToken.chainId === pusdTokenFallback.chainId &&
                    isNativeTokenOrSameAddress(depositToken.address, pusdTokenFallback.address)
                ) {
                    await addFundsWithPolUsdc(spendAmount);
                } else {
                    await addFundsWithSwap({ fromAmount: spendAmount });
                }

                return { proxyAddress: polymarketAddress as Address, spentAmount: spendAmount };
            }),
        async onSuccess({ proxyAddress, spentAmount }) {
            store.set(showEmbeddedWalletUIAtom, true);
            optimisticAddBalance(queryClient, proxyAddress, multipliedBy(spentAmount, depositToken?.price ?? 0));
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
            // A caller that settles the deposit keeps its toast for what it does next.
            if (settledByCaller) return;
            closeSnackbar(toastId);
            enqueueSuccessMessage(<Trans>Your funds are now in your predict wallet.</Trans>);
            navigate({ to: successPath ?? '/bet' });
        },
        onError(error: unknown) {
            store.set(showEmbeddedWalletUIAtom, true);
            closeSnackbar(toastId);
            // Nothing arrived to deposit yet: the caller says the withdrawal is late, which is not a failure.
            if (FundsNotArrivedError.is(error)) return;
            const { id, message: userHint, details } = getUserFacingErrorMessage(error);
            if (id === 'transaction-status-uncertain') {
                void queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] });
                void queryClient.refetchQueries({ queryKey: ['polymarket-balance'] });
                enqueueWarningMessage(<Trans>Transaction unconfirmed</Trans>, { description: userHint });
                return;
            }
            enqueueErrorMessage(<Trans>Failed to add funds.</Trans>, { description: userHint || details });
        },
        onSettled,
    });
}
