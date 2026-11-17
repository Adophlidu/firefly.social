import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { isGreaterThan, isLessThan, minus } from '@dimensiondev/web3/numbers';
import { Trans } from '@lingui/react/macro';
import { useAtomValue } from 'jotai';
import { memo, type ReactNode, useMemo } from 'react';

import { RestrictedRegionTooltip } from '#/components/Geoblock/RestrictedRegionTooltip.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { useNativeTokenGasReserve } from '#/hooks/swap/useNativeTokenGasReserve.js';
import { useResolvedSwapTokens } from '#/hooks/swap/useResolvedSwapTokens.js';
import type { SwapExecutionErrorCode } from '#/hooks/swap/useSwapExecuteCore.js';
import { useSwapQuote } from '#/hooks/swap/useSwapQuote.js';
import { useSwapContextWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useIsSwapBlocked } from '#/hooks/useGeoblock.js';
import { fromAmountAtom, isCrossChainAtom } from '#/store/swap/swapState.js';

export interface SwapActionButtonProps {
    onClick: () => void;
    loading?: boolean;
    disabled?: boolean;
    fromBalance?: string;
    isBalanceLoading?: boolean;
    executionErrorCode?: SwapExecutionErrorCode | null;
    onExecutionErrorReset?: () => void;
}

export const SwapActionButton = memo(function SwapActionButton({
    onClick,
    loading = false,
    disabled = false,
    fromBalance,
    isBalanceLoading = false,
    executionErrorCode,
    onExecutionErrorReset,
}: SwapActionButtonProps) {
    const { fromToken, toToken, resolvedFromChain, areTokenKindsResolved } = useResolvedSwapTokens();
    const fromAmount = useAtomValue(fromAmountAtom);
    const isCrossChain = useAtomValue(isCrossChainAtom);
    const { quote, isPending, error: quoteError, refetch: refetchQuote } = useSwapQuote();
    const { gasReserve } = useNativeTokenGasReserve(fromToken, resolvedFromChain);
    const { isBlocked: isSwapBlocked } = useIsSwapBlocked();

    const { evmAddress, solanaAddress, isPrivyReady } = useSwapContextWalletAddresses();

    const hasWallet = useMemo(() => {
        if (resolvedFromChain === 101 || resolvedFromChain === 501) {
            return !!solanaAddress;
        }
        return !!evmAddress;
    }, [resolvedFromChain, evmAddress, solanaAddress]);

    // Show loading state when balance or quote is loading
    const isLoading = isPending || isBalanceLoading || loading;

    const isInsufficientBalance = useMemo(() => {
        // Don't show insufficient balance while balance is still loading
        if (!fromToken || !fromAmount || isBalanceLoading || fromBalance === undefined) return false;
        return isGreaterThan(fromAmount, fromBalance);
    }, [fromToken, fromAmount, fromBalance, isBalanceLoading]);

    // Check for insufficient gas (native token balance for gas fees)
    const isInsufficientGas = useMemo(() => {
        if (!fromToken || !fromAmount || gasReserve === null || !fromBalance) return false;
        const remaining = minus(fromBalance, fromAmount);
        return isLessThan(remaining, gasReserve);
    }, [fromToken, fromAmount, fromBalance, gasReserve]);

    const buttonState = useMemo<{
        label: ReactNode;
        disabled: boolean;
        isLoading?: boolean;
        onClick?: () => void;
    }>(() => {
        const actionLabel = isCrossChain ? <Trans>Bridge</Trans> : <Trans>Swap</Trans>;

        if (isSwapBlocked) {
            return {
                label: <Trans>Restricted Region</Trans>,
                disabled: true,
            };
        }

        if (!areTokenKindsResolved) {
            return {
                label: actionLabel,
                disabled: true,
            };
        }

        if (!isPrivyReady || !hasWallet) {
            return {
                label: <Trans>Connect Wallet</Trans>,
                disabled: false,
            };
        }

        if (!fromToken || !toToken) {
            return {
                label: actionLabel,
                disabled: true,
            };
        }

        if (!fromAmount || Number.parseFloat(fromAmount) === 0) {
            return {
                label: actionLabel,
                disabled: true,
            };
        }

        // Show loading state during quote or balance loading
        if (isLoading) {
            return {
                label: (
                    <span className="flex items-center justify-center gap-2">
                        <LoadingIcon size="md" />
                        {actionLabel}
                    </span>
                ),
                disabled: true,
                isLoading: true,
            };
        }

        if (isInsufficientBalance) {
            return {
                label: <Trans>Insufficient Balance</Trans>,
                disabled: true,
            };
        }

        if (isInsufficientGas) {
            return {
                label: <Trans>Insufficient Gas</Trans>,
                disabled: true,
            };
        }

        if (executionErrorCode === 'QUOTE_EXPIRED') {
            return {
                label: <Trans>Quote Expired — Refresh</Trans>,
                disabled: false,
                onClick: () => {
                    onExecutionErrorReset?.();
                    onClick();
                },
            };
        }

        if (executionErrorCode === 'QUOTE_CHANGED') {
            return {
                label: <Trans>Quote Updated — Review Again</Trans>,
                disabled: false,
                onClick: () => {
                    onExecutionErrorReset?.();
                    onClick();
                },
            };
        }

        if (quoteError) {
            const userFacingError = getUserFacingErrorMessage(quoteError);
            if (userFacingError.id === 'stock-quote-expired') {
                return {
                    label: <Trans>Quote Expired — Refresh</Trans>,
                    disabled: false,
                    onClick: refetchQuote,
                };
            }
            return {
                label: userFacingError.id === 'unknown' ? quoteError : userFacingError.message,
                disabled: true,
            };
        }

        if (!quote) {
            return {
                label: <Trans>No Route Found</Trans>,
                disabled: true,
            };
        }

        return {
            label: actionLabel,
            disabled: false,
        };
    }, [
        isSwapBlocked,
        areTokenKindsResolved,
        isPrivyReady,
        hasWallet,
        fromToken,
        toToken,
        fromAmount,
        isLoading,
        isInsufficientBalance,
        isInsufficientGas,
        quoteError,
        quote,
        isCrossChain,
        refetchQuote,
        executionErrorCode,
        onExecutionErrorReset,
        onClick,
    ]);

    const isDisabled = disabled || buttonState.disabled || loading;

    // `flex-none` (not `grow-0 shrink-0`) so the merge drops the base `flex-1`
    // (`flex: 1 1 0%`): with a 0% basis an explicit height is void on a column
    // flex item and the button collapses to its label height. `h-12` matches the
    // Transfer page CTA (48px).
    const actionClassName =
        'box-border flex-none h-12 w-full rounded-[48px] text-base font-bold leading-[32px] transition-opacity';

    if (isSwapBlocked) {
        return (
            <RestrictedRegionTooltip>
                <ActionButton type="button" className={actionClassName} disabled>
                    <Trans>Restricted Region</Trans>
                </ActionButton>
            </RestrictedRegionTooltip>
        );
    }

    return (
        <ActionButton
            type="button"
            className={actionClassName}
            onClick={buttonState.onClick ?? onClick}
            disabled={isDisabled}
        >
            {buttonState.label}
        </ActionButton>
    );
});
