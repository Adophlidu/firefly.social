import { web3 } from '@coral-xyz/anchor';
import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { NetworkType } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { RefreshIcon } from '@dimensiondev/icons/RefreshIcon';
import { TransferVerticalIcon } from '@dimensiondev/icons/TransferVerticalIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { safeUnreachable, unreachable } from '@dimensiondev/utils/unreachable';
import { resolveWagmiChain } from '@dimensiondev/web3/chains/resolveWagmiChain';
import { solana as solanaMainnetChain } from '@dimensiondev/web3/chains/sol';
import { ETH_ZERO_ADDRESS, SOL_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { isGreaterThanOrEqualTo, multipliedBy, plus, toFixed } from '@dimensiondev/web3/numbers';
import { formatLamportsToSol } from '@dimensiondev/web3/utils/formatLamportsToSol';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { isNativeTokenDebank } from '@dimensiondev/web3/utils/isNativeTokenDebank';
import { isValidAddress, isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { type HistoryState, Navigate, useNavigate, useRouter } from '@tanstack/react-router';
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { type Address, formatEther } from 'viem';
import { useConnections } from 'wagmi';

import { FlowStepper } from '#/components/FlowStepper.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { buildSendFlowSteps } from '#/components/Send/SendFlowSteps.js';
import {
    type FormValues,
    isAccountSendSupported,
    RoutePath,
    useSendStepSearch,
    useSendToken,
} from '#/components/SendTransactionModal/types.js';
import { queryClient } from '#/configs/queryClient.js';
import { config } from '#/configs/wagmiClient.js';
import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { resolveEvmConnector, switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import { sendChainName } from '#/helpers/send/sendChainName.js';
import { resolveSendQuickAmount } from '#/helpers/send/sendQuickAmount.js';
import { resolveSwapEvmSigningWallet } from '#/helpers/swap/resolveSwapSigningWallet.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { convertDepositUsdToTokenAmount } from '#/hooks/deposit/useDepositAmountConversion.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { recordRecentRecipient } from '#/hooks/useRecentRecipients.js';
import { coinGeckoEndpoint } from '#/providers/coingecko/index.js';
import { getDefaultGas } from '#/providers/ethereum/getDefaultGas.js';
import { EthereumTransfer } from '#/providers/ethereum/Transfer.js';
import { SolanaTransfer } from '#/providers/solana/Transfer.js';
import type { Token, TransferProvider } from '#/providers/types/Transfer.js';

/** 25/50/75/Max quick-amount buttons of the amount page (Figma FW-8185). */
const QUICK_AMOUNT_RATES = [0.25, 0.5, 0.75, 1] as const;

/** Label-left / value-right fee line of the amount page (Figma 2976:2893). */
function FeeLine({ label, children }: { label: ReactNode; children: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-ui-v2-text-tertiary">{label}</span>
            <span className="font-medium text-ui-v2-text-secondary">{children}</span>
        </div>
    );
}

export function EnterAmountView() {
    const { token } = useSendToken();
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
                <AmountForm />
            </div>
        </div>
    );
}

/** The four wizard nodes (Figma 2977:3087); completed nodes carry their chosen mark. */
function useFormSteps({
    token,
    hasRecipient,
    recipientAddress,
}: {
    token: Token;
    hasRecipient: boolean;
    recipientAddress?: string;
}) {
    return useMemo(
        () =>
            buildSendFlowSteps({
                token,
                chainId: token.chainId,
                chainName: sendChainName(token.chainId),
                recipientAddress: hasRecipient ? recipientAddress : undefined,
            }),
        [hasRecipient, recipientAddress, token],
    );
}

function AmountForm() {
    const router = useRouter();
    const { handleSubmit, control, setValue, getValues } = useFormContext<FormValues>();
    const { account: sendAccount } = useSendToken();
    const sendSearch = useSendStepSearch();
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();
    const connections = useConnections();

    const evmTransfer = EthereumTransfer;
    const solanaTransfer = useMemo(() => new SolanaTransfer(privySolanaProvider), []);

    const watching = useWatch({ control });
    const { to, amount } = watching;
    const token = watching.token as Token;
    const networkType = token?.networkType;

    const hasRecipient = Boolean(to && isValidAddress(to));
    const formSteps = useFormSteps({ token, hasRecipient, recipientAddress: to });
    // Predictions/Perps sends to arbitrary recipients wait on backend gaps 2/3.
    const sendSupported = isAccountSendSupported(sendAccount);

    const toQueryKey = networkType === NetworkType.Ethereum ? (to?.toLowerCase() ?? '') : (to ?? '');
    const tokenQueryKey = token ? { id: token.id, chainId: token.chainId, decimals: token.decimals } : null;

    const account = networkType === NetworkType.Solana ? solanaAddress : evmAddress!;
    const { data: availableBalance, isLoading: isLoadingAvailableBalance } = useQuery({
        queryKey: ['token-available-balance', networkType, tokenQueryKey, account],
        enabled: !!token && !!networkType,
        async queryFn() {
            if (!token || !networkType || !account) return null;
            const transfer = resolveTransferProvider(networkType);
            return transfer.getAvailableBalance({
                to: networkType === NetworkType.Solana ? SOL_ZERO_ADDRESS : ETH_ZERO_ADDRESS,
                token,
                amount: '0',
                account,
            });
        },
    });

    const {
        data: estimatedGas,
        isFetching: isEstimatingGas,
        error: estimateGasError,
        refetch: refetchEstimateGas,
    } = useQuery({
        queryKey: ['estimateGas', tokenQueryKey, networkType, toQueryKey, amount],
        async queryFn() {
            if (!to || !amount || !token || !networkType) return null;

            switch (networkType) {
                case NetworkType.Ethereum: {
                    if (!isValidAddressEthereum(to)) return null;
                    const { gas } = await getDefaultGas(config, {
                        token: token as Token<number, Address>,
                        to,
                        amount,
                    });
                    const chain = resolveWagmiChain(token.chainId);
                    if (!chain) return null;
                    const price = await queryClient.ensureQueryData({
                        queryKey: ['fungible', 'token-price', chain.id, ETH_ZERO_ADDRESS],
                        queryFn: () => coinGeckoEndpoint.getFungibleTokenPrice(chain.id, ETH_ZERO_ADDRESS),
                    });
                    const rawGas = gas.toFixed(0);
                    const formatAmount = formatEther(BigInt(rawGas));
                    const usd = multipliedBy(price ?? 0, formatAmount).toString();

                    return {
                        amount: formatAmount,
                        usd,
                        symbol: chain.nativeCurrency.symbol,
                        rawGas,
                    };
                }
                case NetworkType.Solana: {
                    if (!solanaAddress) return null;
                    const transaction = await solanaTransfer.getTransferTransaction({
                        amount,
                        to: to ?? SOL_ZERO_ADDRESS,
                        token,
                    });
                    const latestBlockhash = await solanaTransfer.connection.getLatestBlockhash();
                    transaction.recentBlockhash = latestBlockhash.blockhash;
                    transaction.feePayer = new web3.PublicKey(solanaAddress);
                    const fee = await transaction.getEstimatedFee(solanaTransfer.connection);
                    if (!fee) return null;
                    const price = await coinGeckoEndpoint.getFungibleTokenPrice(
                        solanaMainnetChain.id,
                        SOL_ZERO_ADDRESS,
                    );
                    const formatAmount = removeTrailingZeros(formatLamportsToSol(fee));
                    const usd = multipliedBy(price ?? 0, formatAmount).toString();

                    return {
                        amount: formatAmount,
                        usd,
                        symbol: 'SOL',
                        rawGas: fee.toString(),
                    };
                }
                default:
                    safeUnreachable(networkType);
                    return;
            }
        },
        enabled: !!token && !!to && !!amount,
        retry: 1,
    });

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

    const resolveTransferProvider = useCallback(
        (networkType: NetworkType) => {
            switch (networkType) {
                case NetworkType.Ethereum:
                    return evmTransfer as TransferProvider;
                case NetworkType.Solana:
                    return solanaTransfer;
                default:
                    unreachable(networkType);
            }
        },
        [evmTransfer, solanaTransfer],
    );
    const [{ loading: isSending }, onSubmit] = useAsyncFn(
        async (values: FormValues) => {
            try {
                if (!evmAddress || !solanaAddress) {
                    throw new Error('Wallet not connected');
                }

                const to = values.to;
                const walletAddress = networkType === NetworkType.Ethereum ? evmAddress : solanaAddress;
                const walletType = networkType === NetworkType.Ethereum ? ('evm' as const) : ('sol' as const);
                const recipientType = values.recipient?.source
                    ? ('social_user' as const)
                    : ('onchain_address' as const);

                captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TRANSACTION_CALL, {
                    txn_type: 'transfer',
                    firefly_wallet_address: walletAddress,
                    firefly_wallet_type: walletType,
                    use_firefly_transfer: true,
                    recipient_type: recipientType,
                    recipient_social_handle: values.recipient?.handle ?? undefined,
                });

                const transfer = resolveTransferProvider(networkType);
                let connector: Awaited<ReturnType<typeof resolveEvmConnector>> = null;
                let signingWallet: ReturnType<typeof resolveSwapEvmSigningWallet> = null;
                if (networkType === NetworkType.Ethereum) {
                    signingWallet = resolveSwapEvmSigningWallet(connections, evmAddress, {
                        preferEmbedded: true,
                    });
                    if (signingWallet) connector = await resolveEvmConnector(evmAddress, PRIVY_CONNECTOR_ID);
                    if (signingWallet && connector) {
                        await switchEvmConnectorChain(connector, values.token.chainId);
                    }
                }
                const hash = await transfer.transfer({
                    token: values.token,
                    to,
                    amount: values.amount,
                    connector: connector ?? undefined,
                });

                const chainId = values.token.chainId;

                captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TRANSACTION_SUBMIT_SUCCESS, {
                    txn_type: 'transfer',
                    txn_hash: hash,
                    firefly_wallet_address: walletAddress,
                    firefly_wallet_type: walletType,
                    chain_id: chainId,
                    target_wallet_address: to,
                    use_firefly_transfer: true,
                    recipient_type: recipientType,
                    recipient_social_handle: values.recipient?.handle ?? undefined,
                    token_symbol: values.token.symbol,
                    token_amount: Number(values.amount),
                });

                captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_SUCCESS, {
                    wallet_address: walletAddress,
                    target_wallet_address: to,
                    target_firefly_account_id: values.recipient?.fireflyId ?? undefined,
                    amount: Number(values.amount),
                    currency: values.token.symbol,
                    chain_id: chainId,
                });

                recordRecentRecipient(sendAccount ?? 'tokens', {
                    address: to,
                    networkType,
                    label: values.recipient?.handle,
                    avatar: values.recipient?.avatar,
                });

                router.navigate({
                    to: RoutePath.Success,
                    search: sendSearch,
                    state: { ...values, hash } as unknown as HistoryState,
                });
            } catch (error) {
                router.navigate({
                    to: RoutePath.Failed,
                    search: sendSearch,
                    state: { error } as unknown as HistoryState,
                });
            }
        },
        [evmAddress, solanaAddress, connections, router, networkType, resolveTransferProvider, sendAccount, sendSearch],
    );

    // Confirm submits directly (FW-8247): no review page, and a validation that
    // fails after the last keystroke surfaces here as a toast instead of
    // disabling the button.
    const onConfirm = handleSubmit((values) => {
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
                <FlowStepper
                    steps={formSteps}
                    currentIndex={3}
                    onStepClick={(index) => {
                        switch (index) {
                            case 0:
                                router.navigate({ to: RoutePath.SelectToken, search: sendSearch });
                                return;
                            case 1:
                                router.navigate({ to: RoutePath.SelectNetwork, search: sendSearch });
                                return;
                            case 2:
                                router.navigate({
                                    to: RoutePath.SearchRecipients,
                                    search: isValidAddress(to)
                                        ? sendSearch
                                        : {
                                              ...sendSearch,
                                              keyword: to || '',
                                          },
                                });
                                return;
                        }
                    }}
                />
            </div>
            <div className="no-scrollbar -mx-px flex min-h-0 w-full grow flex-col gap-3 overflow-y-auto px-px">
                <div className="flex w-full flex-col gap-1.5 rounded-2xl bg-ui-v2-surface-base px-4 pb-4 pt-3">
                    <div className="flex w-full items-center justify-between">
                        <span className="text-medium font-semibold text-ui-v2-text-primary">
                            <Trans>Send Amount</Trans>
                        </span>
                        {hasPrice ? (
                            <ClickableButton
                                type="button"
                                aria-label={t`Switch between USD and token amount`}
                                className="flex size-8 items-center justify-center rounded-full text-ui-v2-text-secondary duration-75 active:scale-95"
                                onClick={toggleDenomination}
                            >
                                <TransferVerticalIcon width={16} height={16} />
                            </ClickableButton>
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
                            className="h-10 w-full border-none bg-transparent p-0 text-center text-[40px] font-bold leading-10 text-ui-v2-text-primary outline-none placeholder:font-bold placeholder:text-ui-v2-text-disabled focus:outline-none focus:ring-0"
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
                    <FeeLine label={<Trans>Network Fee</Trans>}>
                        {isEstimatingGas ? (
                            <LoadingIcon size={14} />
                        ) : estimatedGas ? (
                            <>
                                {renderShrankPrice(formatPrice(estimatedGas.amount) ?? '-')} ${estimatedGas.symbol} ≈ $
                                {renderShrankPrice(formatPrice(estimatedGas.usd) ?? '-')}
                            </>
                        ) : estimateGasError ? (
                            <ClickableButton
                                className="flex items-center gap-1"
                                onClick={() => refetchEstimateGas()}
                                type="button"
                            >
                                -
                                <RefreshIcon width={14} height={14} />
                            </ClickableButton>
                        ) : (
                            '-'
                        )}
                    </FeeLine>
                    <FeeLine label={<Trans>Service Fee</Trans>}>
                        <Trans>Free</Trans>
                    </FeeLine>
                    <FeeLine label={<Trans>Est. Receive</Trans>}>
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
                    </FeeLine>
                </div>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-3 pt-3">
                {/* 4 equal pills under the fee rows (Figma 2976:2893), mirroring the Transfer footer. */}
                <div className="flex items-center justify-between gap-3">
                    {QUICK_AMOUNT_RATES.map((rate) => (
                        <ClickableButton
                            key={rate}
                            onClick={() => pickQuickAmount(rate)}
                            loading={isLoadingAvailableBalance}
                            onlyLoading
                            type="button"
                            className="h-11 flex-1 rounded-full bg-ui-v2-surface-elevated text-medium font-semibold text-ui-v2-text-primary duration-75 active:scale-95"
                        >
                            {rate === 1 ? <Trans>Max</Trans> : `${rate * 100}%`}
                        </ClickableButton>
                    ))}
                </div>
                <ActionButton
                    className="h-10 w-full rounded-lg"
                    type="submit"
                    loading={isSending}
                    disabled={!sendSupported || !to || !amount || !token || isValidating}
                >
                    <span className="text-medium">
                        {!sendSupported ? <Trans>Coming soon</Trans> : <Trans>Confirm</Trans>}
                    </span>
                </ActionButton>
            </div>
        </form>
    );
}
