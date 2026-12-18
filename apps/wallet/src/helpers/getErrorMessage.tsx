import { AbortError, UserRejectionError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { InsufficientFundsError, UserRejectedRequestError } from 'viem';

import {
    BelowMinimumDepositError,
    FundsNotArrivedError,
    InsufficientGasError,
    TransactionStatusUncertainError,
} from '#/constants/error.js';
import { MIN_HYPERLIQUID_DEPOSIT_USDC } from '#/constants/hyperliquid.js';
import { RelayBridgeFailedError } from '#/helpers/swap/waitForRelayBridgeStatus.js';

export function getErrorMessage(error: unknown, options?: { fallback?: string; firstLineOnly?: boolean }): string {
    const fallback = options?.fallback ?? 'Unknown error';
    const firstLineOnly = options?.firstLineOnly ?? true;

    const raw =
        error instanceof Error
            ? error.message
            : typeof error === 'string'
              ? error
              : error && typeof error === 'object' && 'message' in error
                ? String((error as any).message)
                : String(error);

    if (!raw || raw === 'undefined' || raw === 'null') return fallback;
    if (!firstLineOnly) return raw;
    return raw.split('\n')[0] || fallback;
}

export interface UserFacingError {
    /**
     * Stable identifier for analytics / conditional UI.
     */
    id: string;
    /**
     * User-facing message (localized).
     */
    message: ReactNode;
    /**
     * Raw details for "See details".
     */
    details: string;
}

interface ErrorHandler {
    id: string;
    test: (error: unknown, details: string) => boolean;
    renderMessage: (error: unknown, details: string) => ReactNode;
}

function getStockMinimumAmount(details: string): string | undefined {
    return /enter at least (.+?) to swap tokenized stocks/i.exec(details)?.[1];
}

const ERROR_HANDLERS: ErrorHandler[] = [
    {
        id: 'aborted',
        test: (error) => AbortError.is(error),
        renderMessage: () => <Trans>Cancelled.</Trans>,
    },
    {
        id: 'transaction-status-uncertain',
        test: (error) => TransactionStatusUncertainError.is(error),
        renderMessage: () => <Trans>Transaction status unconfirmed. Check your activities before trying again.</Trans>,
    },
    {
        id: 'insufficient-gas',
        test: (error, details) =>
            InsufficientGasError.is(error) ||
            error instanceof InsufficientFundsError ||
            /insufficient\s+(gas|funds)|gas\s+required\s+exceeds\s+allowance/i.test(
                getErrorMessage(error, { firstLineOnly: false }),
            ) ||
            /intrinsic gas too low/i.test(details) ||
            /out of gas/i.test(details) ||
            /gas\s+limit/i.test(details) ||
            /base fee exceeds/i.test(details) ||
            /max fee per gas/i.test(details) ||
            /maxPriorityFeePerGas/i.test(details) ||
            /gas\s+price\s+too\s+low/i.test(details) ||
            /transaction underpriced/i.test(details),
        renderMessage: () => <Trans>Not enough gas to pay the network fee.</Trans>,
    },
    {
        id: 'funds-not-arrived',
        test: (error) => FundsNotArrivedError.is(error),
        renderMessage: () => <Trans>The withdrawn funds have not arrived in your wallet yet.</Trans>,
    },
    {
        id: 'below-minimum-deposit',
        test: (error) => BelowMinimumDepositError.is(error),
        renderMessage: () => <Trans>Minimum {MIN_HYPERLIQUID_DEPOSIT_USDC} USDC required</Trans>,
    },
    {
        id: 'relay-bridge-failed',
        test: (error) => error instanceof RelayBridgeFailedError,
        renderMessage: (error) =>
            error instanceof RelayBridgeFailedError && error.status.status.startsWith('refund') ? (
                <Trans>Bridge failed. Your funds were refunded.</Trans>
            ) : (
                <Trans>Your transaction failed.</Trans>
            ),
    },
    {
        id: 'min-return-not-reached',
        test: (_error, details) => /min return not reached/i.test(details),
        renderMessage: () => (
            <Trans>Transaction failed: minimum return amount not reached. Try increasing slippage.</Trans>
        ),
    },
    {
        id: 'contract-execution',
        test: (_error, details) => /execution reverted|\. reverted/i.test(details),
        renderMessage: () => <Trans>Transaction failed during execution.</Trans>,
    },
    {
        id: 'nonce',
        test: (_error, details) =>
            /nonce too low/i.test(details) ||
            /nonce has already been used/i.test(details) ||
            /replacement fee too low/i.test(details),
        renderMessage: () => <Trans>Transaction nonce error. Please try again.</Trans>,
    },
    {
        id: 'user-rejected',
        test: (error, details) =>
            error instanceof UserRejectionError ||
            error instanceof UserRejectedRequestError ||
            (typeof error === 'object' && error !== null && 'code' in error && error.code === 4001) ||
            /user (rejected|denied)|rejected the request|denied transaction|^(cancelled|canceled)$/i.test(details),
        renderMessage: () => <Trans>Transaction was rejected.</Trans>,
    },
    {
        id: 'stock-network-not-supported',
        test: (_error, details) => /not supported for tokenized stocks/i.test(details),
        renderMessage: () => <Trans>Not supported for Tokenized Stocks</Trans>,
    },
    {
        id: 'stock-no-liquidity',
        test: (_error, details) => /no liquidity|no route/i.test(details),
        renderMessage: () => <Trans>No liquidity route found</Trans>,
    },
    {
        id: 'stock-quote-expired',
        test: (_error, details) => /quote.{0,12}expired|expired.{0,12}quote/i.test(details),
        renderMessage: () => <Trans>Quote Expired — Refresh</Trans>,
    },
    {
        id: 'stock-market-closed',
        test: (_error, details) => /market.{0,12}closed/i.test(details),
        renderMessage: () => <Trans>Market Closed</Trans>,
    },
    {
        id: 'stock-trading-suspended',
        test: (_error, details) => /trading.{0,12}suspend|suspend.{0,12}trading/i.test(details),
        renderMessage: () => <Trans>Trading Suspended</Trans>,
    },
    {
        id: 'stock-minimum-amount',
        test: (_error, details) => Boolean(getStockMinimumAmount(details)),
        renderMessage: (_error, details) => {
            const minimumAmount = getStockMinimumAmount(details);
            return minimumAmount ? <Trans>Enter at least {minimumAmount}</Trans> : details;
        },
    },
    {
        id: 'network',
        test: (_error, details) =>
            /network|timeout|timed out|failed to fetch|websocket failed to connect|websocket closed/i.test(details),
        renderMessage: () => <Trans>Network error. Please try again.</Trans>,
    },
];

export function getUserFacingErrorMessage(error: unknown): UserFacingError {
    const details = getErrorMessage(error);
    const causes: unknown[] = [];
    let cause = error;
    while (cause !== undefined && !causes.includes(cause)) {
        causes.push(cause);
        cause = typeof cause === 'object' && cause !== null && 'cause' in cause ? cause.cause : undefined;
    }

    for (const handler of ERROR_HANDLERS) {
        const matched = causes.find((item) => handler.test(item, getErrorMessage(item)));
        if (matched !== undefined) {
            return {
                id: handler.id,
                message: handler.renderMessage(matched, getErrorMessage(matched)),
                details,
            };
        }
    }

    return { id: 'unknown', message: <Trans>Something went wrong.</Trans>, details };
}
