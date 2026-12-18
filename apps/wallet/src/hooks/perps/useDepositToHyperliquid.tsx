import { SwapAccessPath } from '@dimensiondev/enums';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { isLessThan } from '@dimensiondev/web3/numbers';
import { isNativeTokenOrSameAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useComeback } from '#/components/useComeback.js';
import { BelowMinimumDepositError, FundsNotArrivedError } from '#/constants/error.js';
import {
    ARBITRUM_CHAIN_ID,
    ARBITRUM_USDC_ADDRESS,
    ARBITRUM_USDC_DECIMALS,
    HYPERLIQUID_CHAIN_ID,
    hyperliquidUsdcTokenFallback,
    MIN_HYPERLIQUID_DEPOSIT_USDC,
} from '#/constants/hyperliquid.js';
import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';
import {
    closeSnackbar,
    enqueueErrorMessage,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { publishPerpsMutation } from '#/helpers/perpsMutation.js';
import { markPerpsOrderDraftDeposited } from '#/helpers/perpsOrderDraft.js';
import { capturePerpsWalletEvent } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { uploadSwapTx } from '#/helpers/swap/uploadSwapTx.js';
import { clampAmountToDelivered } from '#/helpers/transfer/clampAmountToDelivered.js';
import type { TransferProgressReporter } from '#/helpers/transfer/progress.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useDepositArbitrumUsdcToHyperliquid } from '#/hooks/perps/useDepositArbitrumUsdcToHyperliquid.js';
import { useSwapExecuteCore } from '#/hooks/swap/useSwapExecuteCore.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { store } from '#/store/index.js';

interface Options {
    depositToken?: SwapToken;
    amount: string;
    toastId: string;
    onSettled?: () => void;
    /**
     * The caller awaits the mutation and owns what follows a success (the toast and where it lands),
     * as the Transfer executor does: the perps-deposit close/comeback is skipped. The hook still
     * refreshes the balances, tells the host and reports its failure.
     */
    settledByCaller?: boolean;
    /** The Transfer page reports each phase on its own toast; without it the hook toasts as before. */
    onProgress?: TransferProgressReporter;
}

interface DepositVariables {
    /** Deposit this amount instead of the rendered one: a Transfer leg spends the amount it is called with. */
    amount?: string;
    /** Composite leg B: the EOA's Arbitrum USDC balance before leg A ran; given one, only what arrived since is spent. */
    baseline?: bigint;
}

export function useDepositToHyperliquid({
    depositToken,
    amount,
    toastId,
    onSettled,
    settledByCaller,
    onProgress,
}: Options) {
    const comeback = useComeback('/perps');
    const queryClient = useQueryClient();
    const { evmAddress, solanaAddress, isPrivyReady } = useEmbeddedWalletAddresses();
    const { mutateAsync: transferArbUsdc } = useDepositArbitrumUsdcToHyperliquid({ toastId, onProgress });

    const walletAddress = !depositToken ? null : isSolanaChain(depositToken.chainId) ? solanaAddress : evmAddress;
    const isSameToken =
        depositToken?.chainId === ARBITRUM_CHAIN_ID &&
        isNativeTokenOrSameAddress(depositToken.address, ARBITRUM_USDC_ADDRESS);

    const { execute: depositWithSwap } = useSwapExecuteCore({
        fromToken: depositToken ?? null,
        toToken: hyperliquidUsdcTokenFallback,
        fromAmount: amount,
        fromChainId: depositToken?.chainId ?? null,
        walletAddress,
        slippage: 'auto',
        toChainId: HYPERLIQUID_CHAIN_ID,
        recipientAddress: evmAddress,
        isPrivyReady,
        accessPath: SwapAccessPath.WalletGUI,
        freeGasTxType: FreeGasTxType.TokenTransfer,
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
        mutationFn: (variables: DepositVariables | void) =>
            withSkipPinCodeCheck(async () => {
                const typedAmount = variables?.amount ?? amount;
                store.set(showEmbeddedWalletUIAtom, false);

                if (!walletAddress || !isPrivyReady) {
                    throw new Error('Wallet not ready');
                }
                if (!depositToken) {
                    throw new Error('Deposit token not ready');
                }

                if (isSameToken) {
                    const baseline = variables?.baseline;
                    if (baseline !== undefined) onProgress?.('checking-delivery');
                    // A composite's leg A delivers the typed amount minus the bridge fee,
                    // so leg B deposits what actually arrived, not what was typed (FW-8277).
                    const spendAmount =
                        baseline !== undefined
                            ? await clampAmountToDelivered({
                                  walletAddress,
                                  tokenAddress: ARBITRUM_USDC_ADDRESS,
                                  chainId: ARBITRUM_CHAIN_ID,
                                  decimals: ARBITRUM_USDC_DECIMALS,
                                  amount: typedAmount,
                                  baseline,
                              })
                            : typedAmount;
                    // Hyperliquid never credits a transfer below its deposit floor, so this is the
                    // last check before the funds are gone. Every caller lands here: a bridge fee
                    // can shrink a composite's leg (FW-8277), and a USD minimum lets through less
                    // than 5 USDC whenever USDC trades above $1.
                    if (isLessThan(spendAmount, String(MIN_HYPERLIQUID_DEPOSIT_USDC))) {
                        throw new BelowMinimumDepositError();
                    }
                    await transferArbUsdc(spendAmount);
                } else {
                    await depositWithSwap({ fromAmount: typedAmount });
                }
            }),
        async onSuccess() {
            store.set(showEmbeddedWalletUIAtom, true);
            onProgress?.('settling');
            // The deposit also spends the EOA tokens behind the wallet token lists —
            // refresh them too or the home balances stay stale until a reload (FW-8277).
            await Promise.all([
                invalidatePerpsQueries(queryClient, { includeTokenBalance: true }),
                queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] }),
            ]);
            // A caller that settles the deposit keeps its toast for what it does next.
            if (!settledByCaller) closeSnackbar(toastId);
            // Started from the order form: stay open so comeback lands on the restored form (#11604).
            const returnsToOrderForm = !settledByCaller && markPerpsOrderDraftDeposited();
            if (returnsToOrderForm) {
                capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_DEPOSIT_GATE_SUCCESS, {
                    firefly_wallet_address: evmAddress ?? undefined,
                    amount_usd: Number(amount) * (depositToken?.price ?? 0),
                });
            }
            // A Transfer owns its own outcome: the host only refreshes its perps data. keepWalletOpen also
            // covers a host deployed before `silent` existed.
            await publishPerpsMutation(
                'deposit',
                'success',
                settledByCaller ? { keepWalletOpen: true, silent: true } : { keepWalletOpen: returnsToOrderForm },
            );
            if (settledByCaller) return;
            const didCloseWallet = !returnsToOrderForm && (await closeFireflyWallet());
            // In the iframe the host announces the deposit it was told about above.
            if (!didCloseWallet && !(returnsToOrderForm && isRunningInIframe())) {
                enqueueSuccessMessage(<Trans>Deposit submitted. Funds will appear on Hyperliquid shortly.</Trans>);
            }
            comeback();
        },
        onError(error: unknown) {
            store.set(showEmbeddedWalletUIAtom, true);
            closeSnackbar(toastId);
            // Nothing arrived to deposit yet: the caller says the withdrawal is late, which is not a failure.
            if (FundsNotArrivedError.is(error)) {
                publishPerpsMutation('deposit', 'failed');
                return;
            }
            const { id, message: userHint, details } = getUserFacingErrorMessage(error);
            if (id === 'transaction-status-uncertain') {
                void invalidatePerpsQueries(queryClient, { includeTokenBalance: true });
                void queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] });
                enqueueWarningMessage(<Trans>Transaction unconfirmed</Trans>, { description: userHint });
                return;
            }
            publishPerpsMutation('deposit', 'failed');
            enqueueErrorMessage(<Trans>Deposit failed.</Trans>, { description: userHint || details });
        },
        onSettled,
    });
}
