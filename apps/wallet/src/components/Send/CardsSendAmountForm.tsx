import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { RenaissTransferStatus } from '@dimensiondev/renaiss/types';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { type HistoryState, useNavigate } from '@tanstack/react-router';
import { memo, useEffect, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { FlowStepper } from '#/components/FlowStepper.js';
import { SendFeeLine } from '#/components/Send/SendFeeLine.js';
import { SendQuickAmounts } from '#/components/Send/SendQuickAmounts.js';
import { type FormValues, RoutePath, useSendStepSearch } from '#/components/SendTransactionModal/types.js';
import {
    enqueueCardsWithdrawLimitMessage,
    isCardsWithdrawLimitError,
    openFireflySupportTelegram,
} from '#/helpers/cards/cardsWithdrawLimit.js';
import {
    closeSnackbar,
    enqueueErrorMessage,
    enqueueLoadingMessage,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { getErrorMessage } from '#/helpers/getErrorMessage.js';
import { captureSendCall, captureSendSuccess } from '#/helpers/send/sendTelemetry.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { toSpendableCardsUsd } from '#/helpers/transfer/cardsTransfer.js';
import { resolveTransferMinUsd } from '#/helpers/transfer/minAmounts.js';
import { resolveTransferQuickUsdAmount } from '#/helpers/transfer/quickAmount.js';
import { resolveTransferValidation } from '#/helpers/transfer/validation.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useCardsPortfolioValue } from '#/hooks/cards/useCardsPortfolioValue.js';
import { useCardsWithdraw } from '#/hooks/cards/useCardsWithdraw.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useSendAmountStepClick, useSendFormSteps } from '#/hooks/send/useSendAmountSteps.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { recordRecentRecipient } from '#/hooks/useRecentRecipients.js';
import type { Token } from '#/providers/types/Transfer.js';
import { getCardsWithdrawQuotaQueryOptions } from '#/queries/renaiss/getCardsWithdrawQuotaQueryOptions.js';
import { getRenaissFundingQueryOptions } from '#/queries/renaiss/getRenaissFundingQueryOptions.js';
import { getRenaissWithdrawQuoteQueryOptions } from '#/queries/renaiss/getRenaissWithdrawQuoteQueryOptions.js';

const TOAST_ID = 'cards-send';
const MIN_CARDS_SEND_USD = resolveTransferMinUsd({ from: 'cards', to: 'tokens' });

/**
 * The amount page of a Cards send (FW-8222): one Renaiss withdrawal straight to the recipient, no
 * stop in the Tokens account. The account's own USDT moves 1:1 for free; any other token is
 * relayed by the backend, priced by the `withdraw/prepare` quote. The backend pays the gas a few
 * times a day (MX-19255): the page shows how many withdrawals are left today and, once they are
 * used up, refuses to send and points to Firefly Support.
 */
export const CardsSendAmountForm = memo(function CardsSendAmountForm() {
    const navigate = useNavigate();
    const sendSearch = useSendStepSearch();
    const { handleSubmit, control, setValue, getValues } = useFormContext<FormValues>();
    const watching = useWatch({ control });
    const { to, amount } = watching;
    const token = watching.token as Token;

    const { evmAddress } = useEmbeddedWalletAddresses();
    const { accountAddress } = useRenaissAccount();
    const { cash } = useCardsPortfolioValue();
    const availableUsd = toSpendableCardsUsd(cash);
    const { data: funding } = useQuery(getRenaissFundingQueryOptions(accountAddress));
    const { data: quota, refetch: refetchQuota } = useQuery(
        getCardsWithdrawQuotaQueryOptions(accountAddress, evmAddress),
    );
    const limitReached = quota?.remaining === 0;
    const withdraw = useCardsWithdraw({ kind: 'withdraw' });

    useEffect(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_WITHDRAW_CLICK, {});
    }, []);

    // The account's own token needs no route; anything else is relayed and quoted.
    const isOwnToken =
        !!funding && token.chainId === funding.chainId && isSameAddress(String(token.id), funding.token.address);
    const destination = isOwnToken
        ? null
        : { chainId: token.chainId, address: String(token.id), decimals: token.decimals, symbol: token.symbol };

    const debouncedAmount = useDebouncedValue(amount ?? '', 300);
    const quote = useQuery({
        ...getRenaissWithdrawQuoteQueryOptions({
            safe: accountAddress,
            toAddress: to,
            destination,
            usd: Number(debouncedAmount) > 0 ? debouncedAmount : '',
        }),
        enabled: !isOwnToken && !!accountAddress && !!to && !!destination && Number(debouncedAmount) > 0,
    });
    const feeUsd = isOwnToken ? 0 : (quote.data?.feeUsd ?? null);

    const hasRecipient = Boolean(to && isValidAddress(to));
    const isOwnAccount = hasRecipient && !!accountAddress && isSameAddress(to, accountAddress);
    const formSteps = useSendFormSteps({ token, hasRecipient, recipientAddress: to });
    const onStepClick = useSendAmountStepClick(to ?? '');

    const validation = resolveTransferValidation({
        hasDestination: hasRecipient && !isOwnAccount,
        amount: amount ?? '',
        minUsd: MIN_CARDS_SEND_USD,
        availableUsd,
    });
    // A relayed send needs its quote for the amount being confirmed, so the cost is never unknown.
    const quoteResolved =
        isOwnToken || ((amount ?? '') === debouncedAmount && quote.data !== undefined && quote.data !== null);

    const [inputValue, setInputValue] = useState(() => getValues('amount') ?? '');
    const handleAmountChange = (raw: string) => {
        const normalized = normalizeDecimalInput(raw, { maxDecimals: 2, min: 0 });
        setInputValue(normalized);
        setValue('amount', normalized, { shouldValidate: true });
    };
    const pickQuickAmount = (rate: number) => {
        // The withdraw fee comes out of what arrives, so the whole balance can leave.
        const quick = resolveTransferQuickUsdAmount({ rate, availableUsd, reserveUsd: 0 });
        setInputValue(quick);
        setValue('amount', quick, { shouldValidate: true });
    };

    const onConfirm = handleSubmit(async (values) => {
        if (validation || limitReached || withdraw.isPending) return;
        const walletAddress = accountAddress;
        captureSendCall({ values, walletAddress, walletType: 'evm' });
        enqueueLoadingMessage(<Trans>Sending from your Cards account…</Trans>, {
            toastId: TOAST_ID,
            dismissible: true,
        });
        try {
            const run = () =>
                withdraw.mutateAsync({
                    usd: values.amount,
                    toAddress: values.to,
                    destination: destination
                        ? {
                              chainId: destination.chainId,
                              tokenAddress: destination.address,
                              decimals: destination.decimals,
                          }
                        : undefined,
                });
            // A send to the user's own Tokens address skips the up-front PIN, like a Cards → Tokens transfer;
            // the backend still asks for it when required (2653).
            const status =
                evmAddress && isSameAddress(values.to, evmAddress) ? await withSkipPinCodeCheck(run) : await run();
            // The account's USDT arrives 1:1; a relayed token at least the quoted minimum.
            const sent = status.received ?? values.amount;
            recordRecentRecipient('cards', {
                address: values.to,
                networkType: token.networkType,
                label: values.recipient?.handle,
                avatar: values.recipient?.avatar,
            });
            if (status.status !== RenaissTransferStatus.Success) {
                enqueueSuccessMessage(<Trans>Withdrawal submitted.</Trans>, {
                    toastId: TOAST_ID,
                    description: t`Still processing. Your balance will update once it settles.`,
                });
                navigate({ to: '/', replace: true });
                return;
            }
            captureSendSuccess({ values, walletAddress, walletType: 'evm', amount: sent, hash: status.hash });
            closeSnackbar(TOAST_ID);
            navigate({
                to: RoutePath.Success,
                search: sendSearch,
                state: { ...values, amount: sent, hash: status.hash } as unknown as HistoryState,
            });
        } catch (error) {
            // A cancelled PIN prompt returns to the form without an error.
            if (error instanceof UserRejectionError) {
                closeSnackbar(TOAST_ID);
                return;
            }
            if (isCardsWithdrawLimitError(error)) {
                enqueueCardsWithdrawLimitMessage({ toastId: TOAST_ID });
                void refetchQuota();
                return;
            }
            // Never `/send/failed`: a backend withdrawal is not retried blind, the form stays as typed.
            enqueueErrorMessage(<Trans>Withdrawal failed.</Trans>, {
                toastId: TOAST_ID,
                description: getErrorMessage(error),
            });
        }
    });

    const receiveText = isOwnToken
        ? amount
            ? `${formatTokenItemAmount(amount)} ${token.symbol}`
            : '-'
        : quote.data
          ? `${formatTokenItemAmount(quote.data.receive.amount)} ${quote.data.receive.symbol}`
          : amount
            ? `≈ ${formatPortfolioUSD(amount)}`
            : '-';

    return (
        <form className="flex min-h-0 w-full flex-1 flex-col" onSubmit={onConfirm}>
            <div className="-mx-4 shrink-0 px-4 py-1">
                <FlowStepper steps={formSteps} currentIndex={3} onStepClick={onStepClick} className="shrink-0" />
            </div>
            <div className="no-scrollbar -mx-px flex min-h-0 w-full grow flex-col gap-3 overflow-y-auto px-px">
                <div className="flex w-full flex-col gap-1.5 rounded-2xl bg-ui-v2-surface-base px-4 pb-4 pt-3">
                    <span className="text-medium font-semibold text-ui-v2-text-primary">
                        <Trans>Send Amount</Trans>
                    </span>
                    <label htmlFor="send-amount-input" className="flex w-full cursor-text flex-col items-center py-3">
                        <input
                            id="send-amount-input"
                            type="text"
                            value={inputValue ? `$${inputValue}` : ''}
                            onChange={(e) => handleAmountChange(e.target.value)}
                            autoFocus
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck={false}
                            inputMode="decimal"
                            className="h-10 w-full border-none bg-transparent p-0 text-center text-[40px] font-bold leading-10 text-ui-v2-text-primary outline-none placeholder:font-bold placeholder:text-ui-v2-text-disabled focus:outline-none focus:ring-0"
                            placeholder="$0"
                        />
                    </label>
                    <div className="min-h-5 text-small leading-5 text-ui-v2-text-tertiary">
                        {availableUsd === null ? (
                            <span>
                                <Trans>Available:</Trans> ...
                            </span>
                        ) : (
                            <Trans>Available: {formatPortfolioUSD(availableUsd)}</Trans>
                        )}
                    </div>
                </div>
                <div className="flex w-full flex-col gap-2.5 px-1 pb-1">
                    <SendFeeLine label={<Trans>Service Fee</Trans>}>
                        {feeUsd === null ? (
                            Number(debouncedAmount) > 0 && quote.isFetching ? (
                                <LoadingIcon size="sm" />
                            ) : (
                                '-'
                            )
                        ) : feeUsd === 0 ? (
                            <Trans>Free</Trans>
                        ) : (
                            formatPortfolioUSD(feeUsd)
                        )}
                    </SendFeeLine>
                    <SendFeeLine label={<Trans>Network Fee</Trans>}>
                        <Trans>Free</Trans>
                    </SendFeeLine>
                    <SendFeeLine label={<Trans>Est. Receive</Trans>}>{receiveText}</SendFeeLine>
                    {quota && !limitReached ? (
                        <SendFeeLine label={<Trans>Withdrawals left today</Trans>}>
                            {quota.limit === null ? quota.remaining : `${quota.remaining}/${quota.limit}`}
                        </SendFeeLine>
                    ) : null}
                </div>
                {isOwnAccount ? (
                    <p className="px-1 text-xs leading-4 text-ui-v2-text-danger">
                        <Trans>You can’t withdraw to your Cards account itself.</Trans>
                    </p>
                ) : null}
                {limitReached ? (
                    <section role="alert" className="flex flex-col gap-2 rounded-2xl bg-ui-v2-surface-base p-4">
                        <p className="text-sm font-semibold leading-5 text-ui-v2-text-danger">
                            <Trans>Withdrawal limit reached</Trans>
                        </p>
                        <p className="text-xs leading-4 text-ui-v2-text-tertiary">
                            <Trans>Daily withdrawal limit reached. Contact Firefly Support for help.</Trans>
                        </p>
                        <button
                            type="button"
                            className="self-start text-xs font-semibold leading-4 text-ui-v2-action-primary hover:opacity-80"
                            onClick={() => openFireflySupportTelegram()}
                        >
                            <Trans>Open Telegram</Trans>
                        </button>
                    </section>
                ) : null}
            </div>
            <div className="flex w-full shrink-0 flex-col gap-3 pt-3">
                <SendQuickAmounts isLoading={availableUsd === null} onPick={pickQuickAmount} />
                <ActionButton
                    className="h-10 w-full flex-none rounded-lg"
                    type="submit"
                    loading={withdraw.isPending}
                    disabled={limitReached || validation !== null || !quoteResolved}
                >
                    <span className="text-medium">
                        {limitReached ? (
                            <Trans>Withdrawal limit reached</Trans>
                        ) : validation === 'below-minimum' ? (
                            <Trans>Minimum ${MIN_CARDS_SEND_USD.toFixed(2)}</Trans>
                        ) : validation === 'insufficient-balance' ? (
                            <Trans>Insufficient Balance</Trans>
                        ) : (
                            <Trans>Confirm</Trans>
                        )}
                    </span>
                </ActionButton>
            </div>
        </form>
    );
});
