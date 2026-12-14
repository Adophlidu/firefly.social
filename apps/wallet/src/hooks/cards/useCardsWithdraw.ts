import { parseUsdToUsdtBaseUnits } from '@dimensiondev/renaiss/parseUsdToUsdtBaseUnits';
import {
    type RenaissRelayQuote,
    RenaissTransferStatus,
    type RenaissTransferStatusResponse,
    type RenaissWithdrawRequest,
    type RenaissWithdrawSubmitRequest,
} from '@dimensiondev/renaiss/types';
import { delay } from '@dimensiondev/utils/delay';
import { t } from '@lingui/core/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { notifyCardsWalletChanged } from '#/helpers/cards/notifyCardsWalletChanged.js';
import { resolveRenaissQuoteMinReceive } from '#/helpers/cards/resolveRenaissQuoteMinReceive.js';
import {
    RenaissTransferFailedError,
    waitForRenaissTransferStatus,
} from '#/helpers/cards/waitForRenaissTransferStatus.js';
import {
    RenaissWithdrawSessionTimeoutError,
    waitForRenaissWithdrawSession,
} from '#/helpers/cards/waitForRenaissWithdrawSession.js';
import { holdHostStandby } from '#/helpers/holdHostStandby.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { withPinCodeCheck } from '#/helpers/withPinCodeCheck.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { prepareRenaissWithdraw, submitRenaissWithdraw } from '#/providers/renaiss/renaissApi.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';
import { getRenaissFundingQueryOptions } from '#/queries/renaiss/getRenaissFundingQueryOptions.js';

/** The token the recipient should get; left out, the account's USDT on its own chain. */
interface CardsWithdrawDestination {
    chainId: number;
    tokenAddress: string;
    /** Decimals of the destination token, for a quote that leaves `toToken.decimal` out. */
    decimals?: number;
}

interface CardsWithdrawParams {
    /** USD, 2 decimals at most (1:1 USDT). */
    usd: string;
    toAddress: string;
    destination?: CardsWithdrawDestination;
}

export type CardsWithdrawResult = RenaissTransferStatusResponse & {
    /**
     * At least this much arrives, in human units of the destination token: the Relay quote's
     * `minReceiveAmount` of a swap or bridge. Unset for USDT on the account's chain (it moves 1:1).
     */
    received?: string;
};

interface UseCardsWithdrawOptions {
    /** `transfer` for the Cards → Tokens leg, `withdraw` (default) for a Cards send to any recipient. */
    kind?: 'withdraw' | 'transfer';
}

/** A `POST wallet/withdraw` whose answer was lost is sent once more, under the same idempotency key. */
const SUBMIT_ATTEMPTS = 2;
const SUBMIT_RETRY_DELAY = 2_000;

/**
 * Submits one withdrawal. The backend answers a refusal (a wrong PIN, a known key with another
 * body) with an API error, which is final; only a lost answer (a network error, a timeout) is
 * retried, with the same key so the backend runs the withdrawal once.
 */
async function submitWithdraw(request: RenaissWithdrawSubmitRequest, privyCodeHash: string | undefined) {
    for (let attempt = 1; ; attempt += 1) {
        try {
            return await submitRenaissWithdraw(request, privyCodeHash);
        } catch (error) {
            if (error instanceof RenaissApiError || attempt >= SUBMIT_ATTEMPTS) throw error;
            await delay(SUBMIT_RETRY_DELAY);
        }
    }
}

/** The Relay quote of a swap or bridge, from the prepare preview; `null` for a plain USDT transfer. */
async function quoteWithdraw(request: RenaissWithdrawRequest): Promise<RenaissRelayQuote | null> {
    try {
        return (await prepareRenaissWithdraw(request)).quote ?? null;
    } catch {
        return null;
    }
}

/**
 * Moves Cards cash out of the hosted EOA: `POST wallet/withdraw` answers with a session (the backend
 * funds the gas, approves and broadcasts in the background), the session is polled every 2 s until
 * it carries the hash, then the chain status every 3 s, each for up to 5 minutes. The POST runs in
 * `withPinCodeCheck`: it asks for the payment PIN up front unless the caller opened a skip scope
 * (`withSkipPinCodeCheck`, for a withdrawal to the user's own address), and always when the backend
 * answers 2653 (PIN required); a cancelled prompt rejects with `UserRejectionError`. Every POST
 * carries a fresh UUID v4 idempotency key, reused only by the retry of a lost answer. Resolves the
 * final status: `success`, or `pending` when a deadline passed (show "still processing"); a `fail`
 * status rejects with `RenaissTransferFailedError`, a session the backend gave up on with
 * `RenaissWithdrawSessionFailedError`. On success it notifies (refreshing the Cards queries) and
 * refreshes the token balances. A second call while one runs rejects.
 *
 * With a `destination`, the backend swaps or bridges the USDT through Relay into that token for
 * `toAddress`; a cross-chain one is delivered only once the status says `success` with
 * `method: 'relay'`, and `received` carries the prepare quote's guaranteed minimum (no status
 * reports the delivered amount).
 */
export function useCardsWithdraw({ kind = 'withdraw' }: UseCardsWithdrawOptions = {}) {
    const queryClient = useQueryClient();
    const { accountAddress } = useRenaissAccount();
    const busyRef = useRef(false);

    return useMutation<CardsWithdrawResult, Error, CardsWithdrawParams>({
        mutationFn: async ({ usd, toAddress, destination }) => {
            if (busyRef.current) throw new Error(t`A Cards withdrawal is already in progress.`);
            if (!accountAddress) throw new Error(t`Your Cards account is not ready yet.`);
            if (toAddress.toLowerCase() === accountAddress.toLowerCase()) {
                throw new Error(t`You can’t withdraw to your Cards account itself.`);
            }
            busyRef.current = true;
            // Minutes of PIN prompt and polling: the host must not reload the iframe meanwhile.
            const release = holdHostStandby('cards-transfer');

            try {
                const funding = await queryClient.fetchQuery(getRenaissFundingQueryOptions(accountAddress));
                const request: RenaissWithdrawRequest = {
                    amount: parseUsdToUsdtBaseUnits(usd, funding.token.decimals),
                    toAddress,
                    ...(destination ? { tokenAddress: destination.tokenAddress, chainId: destination.chainId } : {}),
                };
                // The quote bounds what a swap or bridge delivers; the session never reports it.
                const quote = destination ? await quoteWithdraw(request) : null;
                const { sessionId } = await withPinCodeCheck((privyCodeHash) =>
                    // A 2653 answer created nothing, so the retry with the PIN is a new withdrawal.
                    submitWithdraw({ ...request, idempotencyKey: crypto.randomUUID() }, privyCodeHash),
                );

                let hash: string;
                try {
                    hash = (await waitForRenaissWithdrawSession(sessionId)).hash;
                } catch (error) {
                    if (!(error instanceof RenaissWithdrawSessionTimeoutError)) throw error;
                    // Still queued or being reconciled at the deadline: not failed, show "still processing".
                    return {
                        hash: error.session?.hash ?? '',
                        status: RenaissTransferStatus.Pending,
                        method: 'onchain',
                        chainId: funding.chainId,
                        destinationChainId: destination?.chainId ?? funding.chainId,
                        destinationHash: null,
                        error: error.session?.status ?? null,
                    };
                }

                const isCrossChain = !!destination && destination.chainId !== funding.chainId;
                const status = await waitForRenaissTransferStatus('withdraw', hash, {
                    requireRelayDelivery: isCrossChain,
                });
                if (status.status === RenaissTransferStatus.Fail) throw new RenaissTransferFailedError(status);
                if (status.status === RenaissTransferStatus.Success) {
                    captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_WITHDRAW_SUCCESS, { amount_usd: usd });
                    void queryClient.invalidateQueries({ queryKey: ['token-balance'] });
                    // The Tokens side of the wallet total reads this list, not the token balance.
                    void queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] });
                    notifyCardsWalletChanged({ kind, hash });
                }
                const received = quote ? resolveRenaissQuoteMinReceive(quote, destination?.decimals) : null;
                return received === null ? status : { ...status, received };
            } finally {
                busyRef.current = false;
                release();
            }
        },
    });
}
