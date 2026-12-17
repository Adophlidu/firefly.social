import { NetworkType } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { TransferVerticalIcon } from '@dimensiondev/icons/TransferVerticalIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { safeUnreachable, unreachable } from '@dimensiondev/utils/unreachable';
import { ETH_ZERO_ADDRESS, SOL_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { isGreaterThanOrEqualTo, multipliedBy, plus, toFixed } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { isNativeTokenDebank } from '@dimensiondev/web3/utils/isNativeTokenDebank';
import { isValidAddress, isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { type HistoryState, Navigate, useNavigate, useRouter } from '@tanstack/react-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { FlowStepper } from '#/components/FlowStepper.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { CardsSendAmountForm } from '#/components/Send/CardsSendAmountForm.js';
import { CompositeAmountForm } from '#/components/Send/CompositeAmountForm.js';
import { SendFeeLine, SendNetworkFeeLine } from '#/components/Send/SendFeeLine.js';
import { SendQuickAmounts } from '#/components/Send/SendQuickAmounts.js';
import {
    type FormValues,
    RoutePath,
    useSendStepSearch,
    useSendToken,
} from '#/components/SendTransactionModal/types.js';
import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { TransactionStatusUncertainError } from '#/constants/error.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { resolveSendQuickAmount } from '#/helpers/send/sendQuickAmount.js';
import { captureSendCall, captureSendSuccess } from '#/helpers/send/sendTelemetry.js';
import { convertDepositUsdToTokenAmount } from '#/hooks/deposit/useDepositAmountConversion.js';
import { useSendAmountStepClick, useSendFormSteps } from '#/hooks/send/useSendAmountSteps.js';
import { useSendNetworkFeeQuery } from '#/hooks/send/useSendNetworkFeeQuery.js';
import { useSendOnChainTransfer } from '#/hooks/send/useSendOnChainTransfer.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { recordRecentRecipient } from '#/hooks/useRecentRecipients.js';
import { EthereumTransfer } from '#/providers/ethereum/Transfer.js';
import { SolanaTransfer } from '#/providers/solana/Transfer.js';
import type { Token, TransferProvider } from '#/providers/types/Transfer.js';

function resolveTransferProvider(networkType: NetworkType, solanaTransfer: SolanaTransfer): TransferProvider {
    switch (networkType) {
        case NetworkType.Ethereum:
            return EthereumTransfer as TransferProvider;
        case NetworkType.Solana:
            return solanaTransfer;
        default:
            unreachable(networkType);
    }
}

export function EnterAmountView() {
    const { token, account } = useSendToken();
    const sendSearch = useSendStepSearch();
    const navigate = useNavigate();
    const { control } = useFormContext<FormValues>();
    const to = useWatch({ control, name: 'to' });

    if (!token) {
        return <Navigate to={RoutePath.SelectToken} search={sendSearch} />;
    }

    return (
        <div className="flex h-svh w-full flex-col">
            <NavigationBar
                onBack={() =>
                    navigate({
                        to: RoutePath.SearchRecipients,
                        search: isValidAddress(to) ? sendSearch : { ...sendSearch, keyword: to || '' },
                        replace: true,
                    })
                }
            >
                <Trans>Enter Amount</Trans>
            </NavigationBar>
            <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-hidden px-4 pb-2 pt-3">
                {/* The tokens account sends its own holdings; Predictions and Perps run the
                    withdraw + on-chain composite (FW-8185 §4); Cards withdraws straight to the
                    recipient (FW-8222). */}
                {account === 'cards' ? (
                    <CardsSendAmountForm />
                ) : account === 'predictions' || account === 'perps' ? (
                    <CompositeAmountForm />
                ) : (
                    <AmountForm />
                )}
            </div>
        </div>
    );
}

function AmountForm() {
    const router = useRouter();
    const { handleSubmit, control, setValue, getValues } = useFormContext<FormValues>();
    const { account: sendAccount } = useSendToken();
    const sendSearch = useSendStepSearch();
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    const solanaTransfer = useMemo(() => new SolanaTransfer(privySolanaProvider), []);

    const watching = useWatch({ control });
    const { to, amount } = watching;
    const token = watching.token as Token;
    const networkType = token?.networkType;

    const hasRecipient = Boolean(to && isValidAddress(to));
    const formSteps = useSendFormSteps({ token, hasRecipient, recipientAddress: to });
    const onStepClick = useSendAmountStepClick(to ?? '');

    const account = networkType === NetworkType.Solana ? solanaAddress : evmAddress!;
    const tokenQueryKey = token ? { id: token.id, chainId: token.chainId, decimals: token.decimals } : null;
    const toQueryKey = networkType === NetworkType.Ethereum ? (to?.toLowerCase() ?? '') : (to ?? '');
    const { data: availableBalance, isLoading: isLoadingAvailableBalance } = useQuery({
        queryKey: ['token-available-balance', networkType, tokenQueryKey, account],
        enabled: !!token && !!networkType,
        async queryFn() {
            if (!token || !networkType || !account) return null;
            const transfer = resolveTransferProvider(networkType, solanaTransfer);
            return transfer.getAvailableBalance({
                to: networkType === NetworkType.Solana ? SOL_ZERO_ADDRESS : ETH_ZERO_ADDRESS,
                token,
                amount: '0',
                account,
            });
        },
    });

    const networkFee = useSendNetworkFeeQuery({ token, to: to ?? '', amount: amount ?? '' });
    const estimatedGas = networkFee.data;

    const { data: validatedResult, isLoading: isValidating } = useQuery({
        queryKey: ['validate-transfer', toQueryKey, amount, tokenQueryKey, availableBalance, estimatedGas?.rawGas],
        async queryFn() {
            if (!to || !amount || !token || !networkType) return null;

            switch (networkType) {
                case NetworkType.Ethereum:
                    if (!isValidAddressEthereum(to)) return { error: <Trans>This wallet address is invalid</Trans> };
                    break;
                case NetworkType.Solana:
                    if (!isValidAddressSolana(to)) return { error: <Trans>This wallet address is invalid</Trans> };
                    break;
                default:
                    safeUnreachable(networkType);
            }

            const balance = availableBalance || token.balance || '0';
            const totalNeeded =
                networkType === NetworkType.Ethereum && isNativeTokenDebank(token) && estimatedGas?.amount
                    ? plus(amount, estimatedGas.amount).toString()
                    : amount;
            if (!isGreaterThanOrEqualTo(balance, totalNeeded)) {
                return { error: <Trans>Insufficient Balance</Trans> };
            }

            return null;
        },
        enabled: Boolean(to && amount && token && networkType),
        retry: 1,
    });

    // USD ⇄ token denomination of the input (Figma 2976:2893 ⇄ toggle). The form
    // value always keeps token units — gas, validation and submit are
    // denomination-agnostic — while the input shows and takes the selected one.
    const price = Number(token.price ?? 0);
    const hasPrice = Number.isFinite(price) && price > 0;
    const [isUsd, setIsUsd] = useState(false);
    const [inputValue, setInputValue] = useState(() => getValues('amount') ?? '');

    const tokenToUsdText = useCallback(
        (tokenAmount: string) => (tokenAmount ? removeTrailingZeros(toFixed(multipliedBy(tokenAmount, price), 2)) : ''),
        [price],
    );
    const usdToTokenText = useCallback(
        (usdAmount: string) =>
            usdAmount ? convertDepositUsdToTokenAmount(usdAmount, price, token.decimals, true) : '',
        [price, token.decimals],
    );

    const handleAmountChange = (raw: string) => {
        const normalized = normalizeDecimalInput(raw, {
            maxDecimals: isUsd ? 2 : token.decimals,
            min: 0,
        });
        setInputValue(normalized);
        // A USD entry converts rounding down: a send must never exceed the
        // dollar figure the user typed.
        setValue('amount', isUsd ? usdToTokenText(normalized) : normalized, { shouldValidate: true });
    };

    const toggleDenomination = () => {
        if (!hasPrice) return;
        const nextIsUsd = !isUsd;
        // The display is always derived from the form value, never from the
        // previous display string — a USD round-trip (2 decimals) must not
        // drift the shown amount away from the one Confirm submits.
        const tokenAmount = getValues('amount');
        setInputValue(nextIsUsd ? tokenToUsdText(tokenAmount) : tokenAmount);
        setIsUsd(nextIsUsd);
    };

    // 25/50/75/Max quick amounts (FW-8185). Max leaves the network cost behind,
    // but only when the sent token itself pays the gas (native EVM/SOL); an
    // unresolved estimate deducts nothing — submit re-validates the total.
    const pickQuickAmount = (rate: number) => {
        if (!token) return;
        const gasAmount = isNativeTokenDebank(token) ? (estimatedGas?.amount ?? null) : null;
        const tokenAmount = resolveSendQuickAmount({ rate, availableBalance, decimals: token.decimals, gasAmount });
        setValue('amount', tokenAmount, {
            shouldValidate: true,
        });
        setInputValue(isUsd ? tokenToUsdText(tokenAmount) : tokenAmount);
    };

    const transferOnChain = useSendOnChainTransfer();
    // Blocks duplicate submits fired before React commits isSending (e.g. rapid double-click or Enter).
    const isSubmittingRef = useRef(false);
    // Keeps the Confirm button disabled after success or an uncertain outcome while navigation is
    // pending (defaultPendingMs: Infinity keeps this form mounted until the next route loads).
    const [isSubmitLocked, setIsSubmitLocked] = useState(false);
    const [{ loading: isSending }, onSubmit] = useAsyncFn(
        async (values: FormValues) => {
            if (isSubmittingRef.current) return;
            isSubmittingRef.current = true;
            try {
                const networkType = values.token.networkType;
                const to = values.to;
                const walletAddress = networkType === NetworkType.Ethereum ? evmAddress : solanaAddress;
                const walletType = networkType === NetworkType.Ethereum ? ('evm' as const) : ('sol' as const);

                captureSendCall({ values, walletAddress, walletType });

                const hash = await transferOnChain({ token: values.token, to, amount: values.amount });

                captureSendSuccess({ values, walletAddress, walletType, amount: values.amount, hash });

                recordRecentRecipient(sendAccount ?? 'tokens', {
                    address: to,
                    networkType,
                    label: values.recipient?.handle,
                    avatar: values.recipient?.avatar,
                });

                setIsSubmitLocked(true);
                router.navigate({
                    to: RoutePath.Success,
                    search: sendSearch,
                    state: { ...values, hash } as unknown as HistoryState,
                });
            } catch (error) {
                if (TransactionStatusUncertainError.is(error)) {
                    setIsSubmitLocked(true);
                } else {
                    isSubmittingRef.current = false;
                }
                router.navigate({
                    to: RoutePath.Failed,
                    search: sendSearch,
                    state: { error } as unknown as HistoryState,
                });
            }
        },
        [evmAddress, solanaAddress, router, transferOnChain, sendAccount, sendSearch],
    );

    // Confirm submits directly (FW-8247): no review page, and a validation that
    // fails after the last keystroke surfaces here as a toast instead of
    // disabling the button.
    const onConfirm = handleSubmit((values) => {
        if (isSubmittingRef.current) return;
        if (validatedResult?.error) {
            enqueueErrorMessage(validatedResult.error);
            return;
        }
        return onSubmit(values);
    });

    const balance = availableBalance || token.balance || '0';
    const balanceTokenText = formatTokenItemAmount(balance);
    const balanceUsd = hasPrice ? formatTokenUSD(multipliedBy(balance, price).toString()) : null;
    const receiveTokenText = formatTokenItemAmount(amount || '0');
    const receiveUsd = hasPrice ? formatTokenUSD(multipliedBy(amount || '0', price).toString()) : null;

    return (
        <form className="flex min-h-0 w-full flex-1 flex-col" onSubmit={onConfirm}>
            <div className="-mx-4 shrink-0 px-4 py-1">
                <FlowStepper steps={formSteps} currentIndex={3} onStepClick={onStepClick} />
            </div>
            <div className="no-scrollbar -mx-px flex min-h-0 w-full grow flex-col gap-3 overflow-y-auto px-px">
                <div className="flex w-full flex-col gap-1.5 rounded-2xl bg-ui-v2-surface-base px-4 pb-4 pt-3">
                    <div className="flex w-full items-center justify-between">
                        <span className="text-medium font-semibold text-ui-v2-text-primary">
                            <Trans>Send Amount</Trans>
                        </span>
                        {hasPrice ? (
                            <IconButton
                                icon={TransferVerticalIcon}
                                label={t`Switch between USD and token amount`}
                                shape="circle"
                                className="text-ui-v2-text-secondary"
                                onClick={toggleDenomination}
                            />
                        ) : null}
                    </div>
                    <label htmlFor="send-amount-input" className="flex w-full cursor-text flex-col items-center py-3">
                        <input
                            id="send-amount-input"
                            type="text"
                            value={isUsd && inputValue ? `$${inputValue}` : inputValue}
                            onChange={(e) => handleAmountChange(e.target.value)}
                            autoFocus
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck={false}
                            inputMode="decimal"
                            className="h-10 w-full border-none bg-transparent p-0 text-center text-[40px] font-bold leading-10 text-ui-v2-text-primary outline-none placeholder:font-bold placeholder:text-ui-v2-text-disabled focus:outline-none focus:ring-0 focus:placeholder:text-transparent"
                            placeholder={isUsd ? '$0' : '0'}
                        />
                    </label>
                    <div className="min-h-5 text-small leading-5 text-ui-v2-text-tertiary">
                        {isLoadingAvailableBalance ? (
                            <span>
                                <Trans>Available:</Trans> ...
                            </span>
                        ) : balanceUsd ? (
                            <Trans>
                                Available: {balanceUsd} (Est. {balanceTokenText} {token.symbol})
                            </Trans>
                        ) : (
                            <Trans>
                                Available: {balanceTokenText} {token.symbol}
                            </Trans>
                        )}
                    </div>
                </div>
                <div className="flex w-full flex-col gap-2.5 px-1 pb-1">
                    <SendNetworkFeeLine fee={networkFee} />
                    <SendFeeLine label={<Trans>Service Fee</Trans>}>
                        <Trans>Free</Trans>
                    </SendFeeLine>
                    <SendFeeLine label={<Trans>Est. Receive</Trans>}>
                        {amount ? (
                            receiveUsd ? (
                                <Trans>
                                    {receiveTokenText} {token.symbol} ({receiveUsd})
                                </Trans>
                            ) : (
                                <Trans>
                                    {receiveTokenText} {token.symbol}
                                </Trans>
                            )
                        ) : (
                            '-'
                        )}
                    </SendFeeLine>
                </div>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-3 pt-3">
                <SendQuickAmounts isLoading={isLoadingAvailableBalance} onPick={pickQuickAmount} />
                <ActionButton
                    className="h-10 w-full flex-none rounded-lg"
                    type="submit"
                    loading={isSending}
                    disabled={!to || !amount || !token || isValidating || isSubmitLocked}
                >
                    <span className="text-medium">
                        <Trans>Confirm</Trans>
                    </span>
                </ActionButton>
            </div>
        </form>
    );
}
