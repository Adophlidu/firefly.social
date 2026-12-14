import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { RenaissAccountTimeoutError } from '@dimensiondev/renaiss/ensureRenaissAccount';
import { RenaissTransferStatus, type RenaissTransferStatusResponse } from '@dimensiondev/renaiss/types';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useMemo } from 'react';

import type { FeeValue } from '#/components/FeeRow.js';
import { RENAISS_NETWORK } from '#/constants/cards.js';
import { enqueueCardsWithdrawLimitMessage, isCardsWithdrawLimitError } from '#/helpers/cards/cardsWithdrawLimit.js';
import { RenaissTransferFailedError } from '#/helpers/cards/waitForRenaissTransferStatus.js';
import {
    closeSnackbar,
    enqueueErrorMessage,
    enqueueLoadingMessage,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { getTransferAccountDescriptor, isCompositeTransferLeg } from '#/helpers/transfer/accounts/registry.js';
import type { LegResult, TransferAccountLegs, TransferTokenRef } from '#/helpers/transfer/accounts/types.js';
import { resolveCardsTransferToken, toSpendableCardsUsd } from '#/helpers/transfer/cardsTransfer.js';
import { clampAmountToDelivered, readTokenBalance } from '#/helpers/transfer/clampAmountToDelivered.js';
import type { TransferReceive } from '#/helpers/transfer/resolveHubReceive.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useCardsDeposit } from '#/hooks/cards/useCardsDeposit.js';
import { useCardsPortfolioValue } from '#/hooks/cards/useCardsPortfolioValue.js';
import { useCardsWithdraw } from '#/hooks/cards/useCardsWithdraw.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useSwapTokenDetail } from '#/hooks/swap/useSwapTokenDetail.js';
import type {
    TransferAccountView,
    TransferFromToken,
    TransferLegsContext,
    TransferViewContext,
} from '#/hooks/transfer/accounts/types.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { getRenaissDepositQuoteQueryOptions } from '#/queries/renaiss/getRenaissDepositQuoteQueryOptions.js';
import { getRenaissFundingQueryOptions } from '#/queries/renaiss/getRenaissFundingQueryOptions.js';
import { getRenaissWithdrawQuoteQueryOptions } from '#/queries/renaiss/getRenaissWithdrawQuoteQueryOptions.js';

/**
 * The token of the Cards legs (FW-8222): USDT on the Renaiss chain, read from the account's funding
 * (BSC USDT before the account exists; Tokens → Cards creates it; none on testnet until then).
 * Null outside a Cards leg.
 */
export function useCardsTransferToken({ from, to }: TransferPair): TransferViewContext['legToken'] {
    const isCardsLeg = from === 'cards' || to === 'cards';
    const { accountAddress, isLoading: isAccountLoading } = useRenaissAccount();
    const { data: funding, isLoading: isFundingLoading } = useQuery(getRenaissFundingQueryOptions(accountAddress));
    return {
        token: isCardsLeg ? resolveCardsTransferToken({ funding, network: RENAISS_NETWORK }) : null,
        isLoading: isCardsLeg && (isAccountLoading || isFundingLoading),
    };
}

/**
 * The Cards account as the From side: the Renaiss USDT, the Cards cash (not the card value) cut to
 * cents as the balance, and a free fee (the backend pays the withdraw gas). As the To side, the same
 * cash is its balance caption. A Cards leg without a
 * token (testnet before the account exists) cannot run.
 */
export function useCardsTransferView({
    pair: { from, to },
    legToken,
    debouncedAmount,
}: TransferViewContext): TransferAccountView {
    const isFrom = from === 'cards';
    const { cash, isLoading: isCashLoading } = useCardsPortfolioValue();
    const withdrawPreview = useCardsWithdrawPreview({ from, to, debouncedAmount });
    const { token: cardsToken, isLoading: isTokenLoading } = legToken;
    // Read only for the pill's symbol and logo.
    const { data: tokenDetail } = useSwapTokenDetail({
        address: isFrom ? cardsToken?.address : undefined,
        chainId: isFrom ? cardsToken?.chainId : undefined,
    });

    const token = useMemo<TransferFromToken | null>(() => {
        if (!isFrom || !cardsToken) return null;
        return {
            key: `cards-${cardsToken.chainId}-${cardsToken.address}`,
            symbol: tokenDetail?.symbol ?? cardsToken.symbol,
            name: tokenDetail?.name,
            logoUrl: tokenDetail?.logoURI,
            chainId: cardsToken.chainId,
        };
    }, [cardsToken, isFrom, tokenDetail]);

    return {
        token,
        isTokenLoading,
        isAvailableLoading: isTokenLoading || isCashLoading,
        availableUsd: toSpendableCardsUsd(cash),
        balanceUsd: toSpendableCardsUsd(cash),
        reserveUsd: 0,
        fee: withdrawPreview?.fee ?? 'free',
        routeUnavailable: (from === 'cards' || to === 'cards') && !cardsToken && !isTokenLoading,
        sourceReceive: withdrawPreview?.receive,
    };
}

/**
 * The fee and receive preview of leg A of a composite out of Cards (Cards → Predictions/Perps): the
 * withdraw into the destination's funding token, quoted by `wallet/withdraw/prepare` (Relay) on top
 * of the form's debounce. Without a quote (no hosted EOA yet, a failed quote) the fee stays free and the
 * receive the typed amount's USD value. `undefined` off such a pair.
 */
function useCardsWithdrawPreview({
    from,
    to,
    debouncedAmount,
}: {
    from: TransferViewContext['pair']['from'];
    to: TransferViewContext['pair']['to'];
    debouncedAmount: string;
}): { fee: FeeValue; receive: TransferReceive | undefined } | undefined {
    const destination =
        from === 'cards' && to !== null && isCompositeTransferLeg(from, to)
            ? getTransferAccountDescriptor(to).eoaFundingToken
            : undefined;
    const { accountAddress, canDeposit } = useRenaissAccount();
    const { evmAddress } = useEmbeddedWalletAddresses();
    const quoteAmount = useDebouncedValue(debouncedAmount, 500);

    const { data, isLoading } = useQuery(
        getRenaissWithdrawQuoteQueryOptions({
            safe: destination && canDeposit ? accountAddress : null,
            toAddress: evmAddress,
            destination,
            usd: quoteAmount,
        }),
    );

    if (!destination) return undefined;
    if (isLoading || quoteAmount !== debouncedAmount) return { fee: 'loading', receive: 'loading' };
    if (!data) return { fee: 'free', receive: undefined };
    return { fee: data.feeUsd > 0 ? { usd: data.feeUsd } : 'free', receive: data.receive };
}

/**
 * What a Tokens → Cards leg delivers into the hosted EOA and costs: the Renaiss USDT moves 1:1 and
 * leaves the fee to the Tokens account's free-gas check; any other token is quoted by `deposit/prepare`
 * (Relay), debounced on top of the form's own debounce as every quote costs chain reads and a Relay
 * call. Nothing to show before the hosted EOA exists (the route answers 2703/2704 then;
 * `ensureAccount` creates it on submit). `undefined` off a Tokens → Cards pair.
 */
export function useCardsDepositPreview({
    pair: { from, to },
    amount,
    debouncedAmount,
    sourceToken,
    legToken,
}: {
    pair: TransferViewContext['pair'];
    amount: string;
    debouncedAmount: string;
    sourceToken: SwapToken | null | undefined;
    legToken: TransferViewContext['legToken'];
}): { receive: TransferReceive; fee?: FeeValue } | undefined {
    const isDestination = to === 'cards' && getTransferAccountDescriptor(from).isHub === true;
    const { accountAddress, canDeposit } = useRenaissAccount();
    const { evmAddress } = useEmbeddedWalletAddresses();
    const quoteAmount = useDebouncedValue(debouncedAmount, 500);
    const cardsToken = legToken.token;
    const isCardsToken =
        !!sourceToken &&
        !!cardsToken &&
        sourceToken.chainId === cardsToken.chainId &&
        isSameAddress(sourceToken.address, cardsToken.address);
    const shouldQuote = isDestination && !isCardsToken && canDeposit;

    const { data, isLoading } = useQuery(
        getRenaissDepositQuoteQueryOptions({
            safe: shouldQuote ? accountAddress : null,
            fromAddress: evmAddress,
            token: sourceToken,
            amount: quoteAmount,
        }),
    );

    if (!isDestination || !sourceToken) return undefined;
    if (isCardsToken) return { receive: { amount, symbol: cardsToken.symbol } };
    if (!canDeposit || !accountAddress) return { receive: null };
    if (isLoading || quoteAmount !== amount) return { receive: 'loading', fee: 'loading' };
    // A spread of 0 is not "free": the source-chain gas is still unknown here.
    return { receive: data?.receive ?? null, fee: data?.feeUsd ? { usd: data.feeUsd } : 'loading' };
}

/** A failed Cards leg: the backend's `fail` error, a gas shortfall, or the generic hint; a rejected signature stays silent. */
function toastCardsLegError(error: unknown) {
    // Cards → Tokens after today's withdrawals are used up (MX-19255): the app's toast with the support link.
    if (isCardsWithdrawLimitError(error)) {
        enqueueCardsWithdrawLimitMessage();
        return;
    }
    // The Cards account setup gave up after 5 minutes; a later try resumes it.
    if (error instanceof RenaissAccountTimeoutError) {
        enqueueErrorMessage(
            <Trans>
                Setting up your Cards account is taking longer than expected. Please try again in a few minutes.
            </Trans>,
        );
        return;
    }
    if (error instanceof RenaissTransferFailedError) {
        enqueueErrorMessage(<Trans>Transfer failed.</Trans>, { description: error.message });
        return;
    }
    const { id, message: userHint, details } = getUserFacingErrorMessage(error);
    if (id === 'user-rejected' || id === 'aborted') return;
    if (id === 'insufficient-gas') {
        // The deposit pays gas on the source token's chain, which is not always BSC.
        enqueueErrorMessage(<Trans>Not enough gas to pay the network fee.</Trans>);
        return;
    }
    enqueueErrorMessage(<Trans>Transfer failed.</Trans>, { description: userHint || details });
}

/**
 * The Cards legs: the Renaiss withdraw to the embedded EVM wallet and the deposit from it. The
 * deposit spends the EOA token bound when the hook renders: the picked Tokens-account token (in its
 * units) on a leg out of the hub, otherwise the Cards `eoaFundingToken` the source delivered. Both
 * hooks resolve `success`, or `pending` once the 5-minute poll deadline passes. A failing leg closes
 * the caller's toast and reports why; the executor owns the progress and success toasts.
 *
 * In a composite, leg A withdraws into the destination's funding token (Relay swaps or bridges it;
 * `received` is the quote's minimum) and a pending end is left to the executor (the funds are on
 * their way to the Tokens account); leg B deposits the funding token the source delivered (BSC
 * USDT, a plain transfer), cut to what arrived since `readDepositBaseline` (FW-8277).
 */
export function useCardsTransferLegs({
    pair,
    fromToken,
    toastId,
    onProgress,
}: TransferLegsContext): TransferAccountLegs {
    const cardsWithdraw = useCardsWithdraw({ kind: 'transfer' });
    const cardsDeposit = useCardsDeposit({ kind: 'transfer' });
    const { evmAddress } = useEmbeddedWalletAddresses();
    const isComposite = isCompositeTransferLeg(pair.from, pair.to);
    const isFromHub = getTransferAccountDescriptor(pair.from).isHub === true;
    const depositToken: SwapToken | TransferTokenRef | null | undefined = isFromHub
        ? fromToken
        : getTransferAccountDescriptor('cards').eoaFundingToken;

    const settle = async (
        run: () => Promise<RenaissTransferStatusResponse>,
        /** Said when the leg is still settling past the poll deadline; left out, the caller says it. */
        pendingMessage?: ReactNode,
    ): Promise<LegResult> => {
        try {
            const response = await run();
            if (response.status === RenaissTransferStatus.Success) return { status: 'success', hash: response.hash };
            if (pendingMessage) {
                closeSnackbar(toastId);
                enqueueSuccessMessage(pendingMessage);
            }
            return { status: 'pending', hash: response.hash };
        } catch (error) {
            closeSnackbar(toastId);
            toastCardsLegError(error);
            throw error;
        }
    };
    // History hides deposits and withdrawals, so the copy points at the balance instead.
    const stillProcessing = <Trans>Still processing. Your balance will update once it settles.</Trans>;

    return {
        withdrawToEoa: async ({ amount, destination }) => {
            if (!evmAddress) {
                closeSnackbar(toastId);
                enqueueErrorMessage(<Trans>Your wallet is not ready yet.</Trans>);
                throw new Error('The embedded wallet is not ready');
            }
            onProgress?.('submitting');
            let received: string | undefined;
            const leg = await settle(
                async () => {
                    // To the user's own Tokens account: no up-front PIN prompt, like a Cards send to
                    // the own address; `useCardsWithdraw` still asks when the backend requires it (2653).
                    const result = await withSkipPinCodeCheck(() =>
                        cardsWithdraw.mutateAsync({
                            usd: amount,
                            toAddress: evmAddress,
                            ...(destination
                                ? {
                                      destination: {
                                          chainId: destination.chainId,
                                          tokenAddress: destination.address,
                                          decimals: destination.decimals,
                                      },
                                  }
                                : {}),
                        }),
                    );
                    received = result.received;
                    return result;
                },
                // Leg A of a composite stops here and the executor says where the funds are heading.
                isComposite ? undefined : stillProcessing,
            );
            return received === undefined ? leg : { ...leg, received };
        },
        depositFromEoa: async ({ amount, baseline }) => {
            const token = depositToken;
            if (!token) {
                closeSnackbar(toastId);
                enqueueErrorMessage(<Trans>Transfer failed.</Trans>);
                throw new Error('No token to deposit into Cards');
            }
            return settle(
                async () =>
                    cardsDeposit.mutateAsync({
                        // A first deposit creates the Cards account first (minutes, AC-38): the caller's
                        // toast says so, then switches to the transfer copy once the account is ready.
                        onAccountStatus: (status) => {
                            if (status === 'setting-up') {
                                enqueueLoadingMessage(<Trans>Setting up your Cards account…</Trans>, {
                                    toastId,
                                    dismissible: true,
                                    description: <Trans>This can take a few minutes.</Trans>,
                                });
                            } else {
                                enqueueLoadingMessage(<Trans>Transferring to your Cards account...</Trans>, {
                                    toastId,
                                    dismissible: true,
                                });
                            }
                        },
                        // Leg B of a composite spends what leg A delivered to the EOA (the bridge
                        // keeps a fee), never the typed amount nor funds the EOA already held.
                        amount:
                            baseline !== undefined && evmAddress
                                ? await clampAmountToDelivered({
                                      walletAddress: evmAddress,
                                      tokenAddress: token.address,
                                      chainId: token.chainId,
                                      decimals: token.decimals,
                                      amount,
                                      baseline,
                                  })
                                : amount,
                        token: {
                            chainId: token.chainId,
                            address: token.address,
                            decimals: token.decimals,
                            symbol: token.symbol,
                            price: isFromHub ? fromToken?.price : undefined,
                        },
                    }),
                stillProcessing,
            );
        },
        readDepositBaseline: async () => {
            const funding = getTransferAccountDescriptor('cards').eoaFundingToken;
            if (!evmAddress || !funding) throw new Error('Wallet not ready');
            return readTokenBalance({
                walletAddress: evmAddress,
                tokenAddress: funding.address,
                chainId: funding.chainId,
            });
        },
        isPending: cardsWithdraw.isPending || cardsDeposit.isPending,
    };
}
