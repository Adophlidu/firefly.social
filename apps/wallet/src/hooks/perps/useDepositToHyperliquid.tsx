import { SwapAccessPath } from '@dimensiondev/enums';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { isLessThan } from '@dimensiondev/web3/numbers';
import { isNativeTokenOrSameAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { useComeback } from '#/components/useComeback.js';
import { BelowMinimumDepositError } from '#/constants/error.js';
import {
    ARBITRUM_CHAIN_ID,
    ARBITRUM_USDC_ADDRESS,
    ARBITRUM_USDC_DECIMALS,
    HYPERLIQUID_CHAIN_ID,
    hyperliquidUsdcTokenFallback,
    MIN_HYPERLIQUID_DEPOSIT_USDC,
} from '#/constants/hyperliquid.js';
import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';
import { closeSnackbar, enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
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
    /** When set, skip the perps-deposit close/comeback and land here instead (Transfer page). */
    successPath?: string;
    /** Leg B of a composite skips its success toast and navigation — the executor owns both. */
    compositeLegB?: boolean;
    /** The Transfer page reports each phase on its own toast; without it the hook toasts as before. */
    onProgress?: TransferProgressReporter;
}

interface DepositVariables {
    /** Composite leg B: the EOA's Arbitrum USDC balance before leg A ran. */
    baseline?: bigint;
}

export function useDepositToHyperliquid({
    depositToken,
    amount,
    toastId,
    onSettled,
    successPath,
    compositeLegB,
    onProgress,
}: Options) {
    const comeback = useComeback('/perps');
    const navigate = useNavigate();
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
                store.set(showEmbeddedWalletUIAtom, false);

                if (!walletAddress || !isPrivyReady) {
                    throw new Error('Wallet not ready');
                }
                if (!depositToken) {
                    throw new Error('Deposit token not ready');
                }

                if (isSameToken) {
                    if (compositeLegB) onProgress?.('checking-delivery');
                    // A composite's leg A delivers the typed amount minus the bridge fee,
                    // so leg B deposits what actually arrived, not what was typed (FW-8277).
                    const spendAmount = compositeLegB
                        ? await clampAmountToDelivered({
                              walletAddress,
                              tokenAddress: ARBITRUM_USDC_ADDRESS,
                              chainId: ARBITRUM_CHAIN_ID,
                              decimals: ARBITRUM_USDC_DECIMALS,
                              amount,
                              baseline: variables?.baseline,
                          })
                        : amount;
                    // Hyperliquid never credits a transfer below its deposit floor, so this is the
                    // last check before the funds are gone. Every caller lands here: a bridge fee
                    // can shrink a composite's leg (FW-8277), and a USD minimum lets through less
                    // than 5 USDC whenever USDC trades above $1.
                    if (isLessThan(spendAmount, String(MIN_HYPERLIQUID_DEPOSIT_USDC))) {
                        throw new BelowMinimumDepositError();
                    }
                    await transferArbUsdc(spendAmount);
                } else {
                    await depositWithSwap();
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
            closeSnackbar(toastId);
            // Started from the order form: stay open so comeback lands on the restored form (#11604).
            const returnsToOrderForm = !successPath && markPerpsOrderDraftDeposited();
            if (returnsToOrderForm) {
                capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_DEPOSIT_GATE_SUCCESS, {
                    firefly_wallet_address: evmAddress ?? undefined,
                    amount_usd: Number(amount) * (depositToken?.price ?? 0),
                });
            }
            await publishPerpsMutation('deposit', 'success', { keepWalletOpen: returnsToOrderForm });
            if (successPath) {
                if (!compositeLegB) {
                    enqueueSuccessMessage(<Trans>Transfer submitted. Funds will appear on Hyperliquid shortly.</Trans>);
                    navigate({ to: successPath });
                }
                return;
            }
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
            const { message: userHint, details } = getUserFacingErrorMessage(error);
            enqueueErrorMessage(<Trans>Deposit failed.</Trans>, { description: userHint || details });
            publishPerpsMutation('deposit', 'failed');
        },
        onSettled,
    });
}
