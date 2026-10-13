import { SwapAccessPath } from '@dimensiondev/enums';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { isNativeTokenOrSameAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { useComeback } from '#/components/useComeback.js';
import {
    ARBITRUM_CHAIN_ID,
    ARBITRUM_USDC_ADDRESS,
    HYPERLIQUID_CHAIN_ID,
    hyperliquidUsdcTokenFallback,
} from '#/constants/hyperliquid.js';
import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';
import { closeSnackbar, enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { publishPerpsMutation } from '#/helpers/perpsMutation.js';
import { uploadSwapTx } from '#/helpers/swap/uploadSwapTx.js';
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
}

export function useDepositToHyperliquid({
    depositToken,
    amount,
    toastId,
    onSettled,
    successPath,
    compositeLegB,
}: Options) {
    const comeback = useComeback('/perps');
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { evmAddress, solanaAddress, isPrivyReady } = useEmbeddedWalletAddresses();
    const { mutateAsync: transferArbUsdc } = useDepositArbitrumUsdcToHyperliquid({ toastId });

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

                if (isSameToken) {
                    await transferArbUsdc(amount);
                } else {
                    await depositWithSwap();
                }
            }),
        async onSuccess() {
            store.set(showEmbeddedWalletUIAtom, true);
            // The deposit also spends the EOA tokens behind the wallet token lists —
            // refresh them too or the home balances stay stale until a reload (FW-8277).
            await Promise.all([
                invalidatePerpsQueries(queryClient, { includeTokenBalance: true }),
                queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] }),
            ]);
            closeSnackbar(toastId);
            await publishPerpsMutation('deposit', 'success');
            if (successPath) {
                if (!compositeLegB) {
                    enqueueSuccessMessage(<Trans>Transfer submitted. Funds will appear on Hyperliquid shortly.</Trans>);
                    navigate({ to: successPath });
                }
                return;
            }
            const didCloseWallet = await closeFireflyWallet();
            if (!didCloseWallet) {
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
