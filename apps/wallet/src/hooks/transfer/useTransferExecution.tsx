import { Trans } from '@lingui/react/macro';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import type { Address } from 'viem';

import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS, arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { closeSnackbar, enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import { useAddFunds } from '#/hooks/bet/useAddFunds.js';
import { useDepositToHyperliquid } from '#/hooks/perps/useDepositToHyperliquid.js';
import { usePerpsWithdraw } from '#/hooks/perps/usePerpsWithdraw.js';
import {
    type PolymarketWithdrawTarget,
    usePolymarketWithdrawToWallet,
} from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';
import type { SwapToken } from '#/providers/swap/types.js';
import type { PerpsWithdrawStatus } from '#/providers/types/Firefly.js';
import { store } from '#/store/index.js';
import { transferTokenAtom } from '#/store/transfer/transferSettings.js';

export interface TransferExecutionContext {
    pair: TransferPair;
    /**
     * Amount as typed: token units for tokens-account legs (token-amount input
     * mode), USD for predictions/perps legs.
     */
    amount: string;
    /** Token the tokens account spends; unused by predictions/perps legs. */
    fromToken: SwapToken | null;
    /** Whitelist target the predictions account withdraws; unused otherwise. */
    polymarketTarget: PolymarketWithdrawTarget | null;
    proxyAddress?: Address;
}

const TOAST_ID = 'unified-transfer';
const SUCCESS_PATH = '/';

/**
 * Executes one leg of the FW-8185 transfer matrix. Single-account legs map onto
 * the existing fund hooks; the two composite legs (Predictions↔Perps) run
 * withdraw → deposit sequentially through the user's Arbitrum USDC balance —
 * until the backend ships an orchestrated endpoint, a leg-B failure leaves the
 * funds safely in the embedded wallet and says so.
 */
export function useTransferExecution({
    pair,
    amount,
    fromToken,
    polymarketTarget,
    proxyAddress,
}: TransferExecutionContext) {
    const navigate = useNavigate();
    const [isComposing, setIsComposing] = useState(false);

    const legKey = `${pair.from}>${pair.to}`;
    const isComposite = legKey === 'predictions>perps' || legKey === 'perps>predictions';

    // Composite legs bridge over Arbitrum USDC, so their second leg always spends it.
    const depositToken = pair.from === 'tokens' ? fromToken : arbUsdcTokenFallback;

    const addFunds = useAddFunds({
        depositToken: depositToken ?? undefined,
        polymarketAddress: proxyAddress,
        amount,
        toastId: TOAST_ID,
        successPath: SUCCESS_PATH,
    });
    const depositToHyperliquid = useDepositToHyperliquid({
        depositToken: depositToken ?? undefined,
        amount,
        toastId: TOAST_ID,
        successPath: SUCCESS_PATH,
    });
    const polymarketWithdraw = usePolymarketWithdrawToWallet({
        targetToken: polymarketTarget,
        proxyAddress,
        amount,
        toastId: TOAST_ID,
        successPath: SUCCESS_PATH,
        // Leg A of Predictions→Perps must stay on the page for the deposit leg.
        navigateOnSuccess: legKey !== 'predictions>perps',
    });
    const perpsWithdraw = usePerpsWithdraw();

    const isPending =
        addFunds.isPending ||
        depositToHyperliquid.isPending ||
        polymarketWithdraw.isPending ||
        perpsWithdraw.isPending ||
        isComposing;

    const execute = useCallback(() => {
        const rememberToken = () => {
            if (pair.from === 'tokens' && pair.to && fromToken) {
                store.set(transferTokenAtom(pair.from, pair.to), {
                    tokenId: fromToken.address,
                    chainId: fromToken.chainId,
                });
            }
        };
        const goHome = () => navigate({ to: SUCCESS_PATH });

        const withdrawPerpsToArbUsdc = () =>
            perpsWithdraw
                .mutateAsync({
                    amount,
                    destinationChainId: ARBITRUM_CHAIN_ID,
                    destinationCurrency: ARBITRUM_USDC_ADDRESS,
                    onDelayed: () => {
                        enqueueSuccessMessage(<Trans>Your withdrawal is arriving later than usual.</Trans>);
                        if (!isComposite) goHome();
                    },
                })
                .then((status) => {
                    if (!isComposite) {
                        rememberToken();
                        goHome();
                    }
                    return status;
                });

        switch (legKey) {
            case 'tokens>predictions':
                addFunds.mutate(undefined, { onSuccess: rememberToken });
                return;
            case 'tokens>perps':
                depositToHyperliquid.mutate(undefined, { onSuccess: rememberToken });
                return;
            case 'predictions>tokens':
                polymarketWithdraw.mutate();
                return;
            case 'perps>tokens':
                void withdrawPerpsToArbUsdc().catch((error: unknown) => {
                    closeSnackbar(TOAST_ID);
                    const { message: userHint, details } = getUserFacingErrorMessage(error);
                    enqueueErrorMessage(<Trans>Withdrawal failed.</Trans>, { description: userHint || details });
                });
                return;
            case 'predictions>perps':
            case 'perps>predictions': {
                setIsComposing(true);
                // Both arms settle to the perps-withdraw status shape (null for the
                // Polymarket arm) so a `delayed` bridge can stop the chain early.
                const legA: () => Promise<PerpsWithdrawStatus | null> =
                    legKey === 'predictions>perps'
                        ? async () => {
                              await polymarketWithdraw.mutateAsync();
                              return null;
                          }
                        : withdrawPerpsToArbUsdc;
                void legA()
                    .then((status): Promise<unknown> | null => {
                        // A delayed bridge cannot fund leg B yet — stop here; the funds
                        // are on their way to the embedded wallet.
                        if (status?.status === 'delayed') return null;
                        closeSnackbar(TOAST_ID);
                        return legKey === 'predictions>perps'
                            ? depositToHyperliquid.mutateAsync()
                            : addFunds.mutateAsync();
                    })
                    .then((result) => {
                        if (result === null) return;
                        enqueueSuccessMessage(<Trans>Transfer completed.</Trans>);
                        goHome();
                    })
                    .catch(() => {
                        // The failed hook already toasted its own error; reassure that
                        // leg A's funds sit safely in the embedded wallet.
                        enqueueSuccessMessage(<Trans>Your funds are safe in your Firefly Token account.</Trans>, {
                            toastId: TOAST_ID,
                        });
                    })
                    .finally(() => setIsComposing(false));
                return;
            }
            default:
                return;
        }
    }, [
        addFunds,
        amount,
        depositToHyperliquid,
        fromToken,
        isComposite,
        legKey,
        navigate,
        perpsWithdraw,
        polymarketWithdraw,
        pair.from,
        pair.to,
    ]);

    return { execute, isPending, toastId: TOAST_ID };
}
