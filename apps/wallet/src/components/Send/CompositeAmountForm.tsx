import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { FlowStepper } from '#/components/FlowStepper.js';
import { SendFeeLine, SendNetworkFeeLine } from '#/components/Send/SendFeeLine.js';
import { SendQuickAmounts } from '#/components/Send/SendQuickAmounts.js';
import { type FormValues, useSendToken } from '#/components/SendTransactionModal/types.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { resolveTransferQuickUsdAmount } from '#/helpers/transfer/quickAmount.js';
import { resolveTransferValidation } from '#/helpers/transfer/validation.js';
import { useSendAmountStepClick, useSendFormSteps } from '#/hooks/send/useSendAmountSteps.js';
import { useSendExecution } from '#/hooks/send/useSendExecution.js';
import { useSendNetworkFeeQuery } from '#/hooks/send/useSendNetworkFeeQuery.js';
import { useSendWithdrawQuote } from '#/hooks/send/useSendWithdrawQuote.js';
import { useIsPerpsBlocked } from '#/hooks/useGeoblock.js';
import type { Token } from '#/providers/types/Transfer.js';

/**
 * The amount page of a Predictions/Perps send (FW-8185 §4): the input is the USD
 * leaving the account, the available balance its withdrawable USD, and the fees
 * the withdraw quote plus the leg-B transfer gas. Confirm runs the composite
 * (withdraw-to-EOA, then on-chain transfer to the recipient).
 */
export const CompositeAmountForm = memo(function CompositeAmountForm() {
    const { handleSubmit, control, setValue, getValues } = useFormContext<FormValues>();
    const { account: sendAccount } = useSendToken();
    const watching = useWatch({ control });
    const { to, amount } = watching;
    const token = watching.token as Token;
    const account = sendAccount === 'perps' ? ('perps' as const) : ('predictions' as const);

    const debouncedAmount = useDebouncedValue(amount ?? '', 300);
    const quote = useSendWithdrawQuote({ account, token, debouncedAmount });
    const { feeUsd, expectedAmount } = quote;

    const hasRecipient = Boolean(to && isValidAddress(to));
    const formSteps = useSendFormSteps({ token, hasRecipient, recipientAddress: to });
    const onStepClick = useSendAmountStepClick(to ?? '');

    // A perps send runs a perps withdraw leg, so the geoblock that guards every
    // other perps leg blocks it here too.
    const { isBlocked: isPerpsBlocked } = useIsPerpsBlocked();
    const validation = resolveTransferValidation({
        hasDestination: hasRecipient,
        amount: amount ?? '',
        minUsd: quote.minUsd,
        availableUsd: quote.availableUsd,
        routeUnavailable: account === 'perps' && isPerpsBlocked,
    });
    // Confirm needs a resolved quote: an unresolved or errored one leaves the real
    // cost unknown, so the button stays blocked instead of firing a blind withdraw.
    // The quote must also be for the amount being confirmed, not the one before the debounce caught up.
    const quoteResolved =
        (amount ?? '') === debouncedAmount && feeUsd !== null && (account === 'perps' || expectedAmount !== null);

    // Leg-B gas is estimated on the expected delivery (token units); perps has no
    // client-side amount-out, but a transfer's gas does not depend on its amount.
    const networkFee = useSendNetworkFeeQuery({ token, to: to ?? '', amount: expectedAmount ?? amount ?? '' });

    const { execute, isPending: isSending } = useSendExecution({ account, token, amount: amount ?? '' });

    const [inputValue, setInputValue] = useState(() => getValues('amount') ?? '');
    const handleAmountChange = (raw: string) => {
        // USD-only input (FW-8185 §4): two decimals, stored into the form as typed.
        const normalized = normalizeDecimalInput(raw, { maxDecimals: 2, min: 0 });
        setInputValue(normalized);
        setValue('amount', normalized, { shouldValidate: true });
    };

    // 25/50/75/Max over the withdrawable USD: the amount is what leaves the account, fees included.
    const pickQuickAmount = (rate: number) => {
        const quick = resolveTransferQuickUsdAmount({ rate, availableUsd: quote.availableUsd, reserveUsd: 0 });
        setInputValue(quick);
        setValue('amount', quick, { shouldValidate: true });
    };

    const onConfirm = handleSubmit((values) => execute(values, expectedAmount));

    // Predictions shows the previewed delivery; perps has no client-side
    // amount-out, so its estimate stays in USD (risk accepted in the spec), less the gas the withdraw
    // takes out of the amount.
    const receiveTokenText = expectedAmount !== null ? formatTokenItemAmount(expectedAmount) : null;
    const receiveUsd = Math.max(Number(amount || 0) - quote.sendFeeUsd, 0);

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
                            className="h-10 w-full border-none bg-transparent p-0 text-center text-[40px] font-bold leading-10 text-ui-v2-text-primary outline-none placeholder:font-bold placeholder:text-ui-v2-text-disabled focus:outline-none focus:ring-0 focus:placeholder:text-transparent"
                            placeholder="$0"
                        />
                    </label>
                    <div className="min-h-5 text-small leading-5 text-ui-v2-text-tertiary">
                        {quote.isLoading ? (
                            <span>
                                <Trans>Available:</Trans> ...
                            </span>
                        ) : (
                            <Trans>Available: {formatPortfolioUSD(quote.availableUsd ?? 0)}</Trans>
                        )}
                    </div>
                </div>
                <div className="flex w-full flex-col gap-2.5 px-1 pb-1">
                    <SendFeeLine label={<Trans>Service Fee</Trans>}>
                        {feeUsd === null ? (
                            Number(debouncedAmount) > 0 ? (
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
                    <SendNetworkFeeLine fee={networkFee} />
                    <SendFeeLine label={<Trans>Est. Receive</Trans>}>
                        {receiveTokenText !== null ? (
                            <Trans>
                                {receiveTokenText} {token.symbol}
                            </Trans>
                        ) : receiveUsd > 0 ? (
                            `≈ ${formatPortfolioUSD(receiveUsd)}`
                        ) : (
                            '-'
                        )}
                    </SendFeeLine>
                </div>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-3 pt-3">
                <SendQuickAmounts isLoading={quote.isLoading} onPick={pickQuickAmount} />
                <ActionButton
                    className="h-10 w-full flex-none rounded-lg"
                    type="submit"
                    loading={isSending}
                    disabled={validation !== null || !quoteResolved}
                >
                    <span className="text-medium">
                        {validation === 'below-minimum' ? (
                            <Trans>Minimum ${quote.minUsd.toFixed(2)}</Trans>
                        ) : validation === 'insufficient-balance' ? (
                            <Trans>Insufficient Balance</Trans>
                        ) : validation === 'route-unavailable' ? (
                            <Trans>Not supported route</Trans>
                        ) : (
                            <Trans>Confirm</Trans>
                        )}
                    </span>
                </ActionButton>
            </div>
        </form>
    );
});
