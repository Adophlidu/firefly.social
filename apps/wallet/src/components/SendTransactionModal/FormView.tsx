import { web3 } from '@coral-xyz/anchor';
import InfoIcon from '@dimensiondev/assets/info-outline.svg';
import SearchIcon from '@dimensiondev/assets/search.svg';
import WalletIcon from '@dimensiondev/assets/wallet.fill.svg';
import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { NetworkType, Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useAutoHeightTextarea } from '@dimensiondev/hooks/useAutoHeightTextarea';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { safeUnreachable, unreachable } from '@dimensiondev/utils/unreachable';
import { resolveWagmiChain } from '@dimensiondev/web3/chains/resolveWagmiChain';
import { solana as solanaMainnetChain } from '@dimensiondev/web3/chains/sol';
import { ETH_ZERO_ADDRESS, SOL_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { isGreaterThanOrEqualTo, multipliedBy, plus } from '@dimensiondev/web3/numbers';
import { formatLamportsToSol } from '@dimensiondev/web3/utils/formatLamportsToSol';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { isNativeTokenDebank } from '@dimensiondev/web3/utils/isNativeTokenDebank';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { isValidAddress, isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { isValidDomainEthereum } from '@dimensiondev/web3/utils/isValidDomain';
import { isZeroAddressEthereum } from '@dimensiondev/web3/utils/isZeroAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { type HistoryState, Navigate, useNavigate, useRouter } from '@tanstack/react-router';
import { omit } from 'lodash-es';
import { ChevronDown, RefreshCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { type Address, formatEther } from 'viem';
import { useConnections } from 'wagmi';

import { ActionButton } from '#/components/ActionButton.js';
import { FlowStepper } from '#/components/FlowStepper.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { buildSendFlowSteps } from '#/components/Send/SendFlowSteps.js';
import {
    isOnlyAddress,
    isSocialRecipient,
    RecipientItem,
    type RecipientItemProps,
} from '#/components/SendTransactionModal/RecipientItem.js';
import {
    type FormValues,
    isAccountSendSupported,
    RoutePath,
    useSendStepSearch,
    useSendToken,
} from '#/components/SendTransactionModal/types.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { queryClient } from '#/configs/queryClient.js';
import { config } from '#/configs/wagmiClient.js';
import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { resolveEvmConnector, switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import { sendChainName } from '#/helpers/send/sendChainName.js';
import { resolveSendQuickAmount } from '#/helpers/send/sendQuickAmount.js';
import { resolveSwapEvmSigningWallet } from '#/helpers/swap/resolveSwapSigningWallet.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { recordRecentRecipient } from '#/hooks/useRecentRecipients.js';
import { coinGeckoEndpoint } from '#/providers/coingecko/index.js';
import { getDefaultGas } from '#/providers/ethereum/getDefaultGas.js';
import { EthereumTransfer } from '#/providers/ethereum/Transfer.js';
import { fireflyWorkerEndpoint } from '#/providers/firefly/worker.js';
import { SolanaTransfer } from '#/providers/solana/Transfer.js';
import type { Token, TransferProvider } from '#/providers/types/Transfer.js';

/** 25/50/75/Max quick-amount buttons of the send form (Figma FW-8185). */
const QUICK_AMOUNT_RATES = [0.25, 0.5, 0.75, 1] as const;

export function FormView() {
    const { token } = useSendToken();
    const sendSearch = useSendStepSearch();
    const navigate = useNavigate();

    if (!token) {
        return <Navigate to={RoutePath.SelectToken} search={sendSearch} />;
    }

    return (
        <div className="box-border flex h-screen flex-col">
            <NavigationBar onBack={() => navigate({ to: '/', replace: true })}>
                <Trans>Send</Trans>
            </NavigationBar>
            <div className="no-scrollbar min-h-0 overflow-auto p-4 pb-0">
                <Form />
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

function Form() {
    const router = useRouter();
    const { handleSubmit, control, register, setValue, getValues } = useFormContext<FormValues>();
    const { account: sendAccount } = useSendToken();
    const sendSearch = useSendStepSearch();
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();
    const connections = useConnections();

    const evmTransfer = EthereumTransfer;
    const solanaTransfer = useMemo(() => new SolanaTransfer(privySolanaProvider), []);

    const watching = useWatch({ control });
    const { to, amount } = watching;
    const token = watching.token as Token;
    const recipient = watching.recipient as RecipientItemProps | undefined;
    const showRecipient = recipient && !isOnlyAddress(recipient) && recipient?.address === watching.to;
    const networkType = token?.networkType;

    const [isFocusingAddressInput, setIsFocusingAddressInput] = useState(false);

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

    // Direct ENS entry in the To field (FW-8237): a fully typed domain resolves
    // through the ENS worker and becomes the picked recipient — the field swaps
    // to the address and the overlay shows it with the domain as the secondary
    // line, the same result as picking the name from the search page. A domain
    // the lookup cannot resolve is reported as such, not as an invalid address.
    const debouncedTo = useDebouncedValue(to ?? '', 500);
    const [unresolvedDomain, setUnresolvedDomain] = useState<string | null>(null);
    useEffect(() => {
        if (networkType !== NetworkType.Ethereum || !isValidDomainEthereum(debouncedTo)) {
            // A failure must not outlive the text it failed on.
            setUnresolvedDomain(null);
            return;
        }
        const domain = debouncedTo;
        const controller = new AbortController();
        fireflyWorkerEndpoint
            .lookup(domain, { signal: controller.signal })
            .then((address) => {
                // The user may have kept typing (or pasted an address) while the
                // debounce lagged — only apply the lookup to the text it resolved.
                if (controller.signal.aborted || getValues('to') !== domain) return;
                if (!address || !isValidAddressEthereum(address) || isZeroAddressEthereum(address)) {
                    setUnresolvedDomain(domain);
                    return;
                }
                setUnresolvedDomain(null);
                setValue('to', address, { shouldValidate: true });
                setValue('recipient', {
                    address,
                    ens: domain,
                    avatar: getStampAvatarByProfileId(Source.Wallet, domain),
                    addressPrimary: true,
                });
            })
            .catch(() => {
                // Unresolvable or unreachable: leave the text; the button explains.
                if (!controller.signal.aborted && getValues('to') === domain) setUnresolvedDomain(domain);
            });
        return () => {
            controller.abort();
        };
    }, [debouncedTo, networkType, getValues, setValue]);

    // 25/50/75/Max quick amounts (FW-8185). Max leaves the network cost behind,
    // but only when the sent token itself pays the gas (native EVM/SOL); an
    // unresolved estimate deducts nothing — submit re-validates the total.
    const pickQuickAmount = (rate: number) => {
        if (!token) return;
        const gasAmount = isNativeTokenDebank(token) ? (estimatedGas?.amount ?? null) : null;
        setValue('amount', resolveSendQuickAmount({ rate, availableBalance, decimals: token.decimals, gasAmount }), {
            shouldValidate: true,
        });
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

    useAutoHeightTextarea(() => document.getElementById('send-transaction-recipient') as HTMLTextAreaElement);

    return (
        <form
            className="flex min-h-0 w-full flex-col items-center gap-4 md:rounded-xl"
            onSubmit={handleSubmit((values) => onSubmit(values))}
        >
            <div className="no-scrollbar -mx-px flex min-h-0 w-full grow flex-col gap-3 overflow-y-auto px-px">
                <div className="-mx-4 px-4 py-1">
                    <FlowStepper
                        steps={formSteps}
                        currentIndex={hasRecipient ? 3 : 2}
                        onStepClick={(index) => {
                            if (index <= 1) router.navigate({ to: RoutePath.SelectToken, search: sendSearch });
                        }}
                    />
                </div>
                <ClickableButton
                    className="flex w-full items-center justify-between rounded-xl bg-line p-4"
                    onClick={() => router.navigate({ to: RoutePath.SelectToken })}
                >
                    <div className="flex min-w-0 items-center gap-x-4">
                        <TokenIcon
                            icon={token.logoUrl}
                            networkType={networkType}
                            chainId={token.chainId}
                            size={36}
                            symbol={token.symbol}
                            name={token.name}
                        />
                        <div className="flex min-w-0 flex-col space-y-1 text-left text-medium">
                            <span className="h-[18px] truncate leading-[18px]">{token.name}</span>
                            <span className="h-3.5 truncate text-[13px] leading-[14px] text-second">
                                <Trans>
                                    Balance:{' '}
                                    {isLoadingAvailableBalance
                                        ? '...'
                                        : formatTokenItemAmount(availableBalance || token.balance || '0')}{' '}
                                    {token.symbol || '-'}
                                </Trans>
                            </span>
                        </div>
                    </div>
                    <div className="flex flex-col items-end justify-center">
                        <ChevronDown width={18} height={18} />
                    </div>
                </ClickableButton>
                <div className="text-sm font-medium">
                    <Trans>To</Trans>
                </div>
                <div className="relative flex w-full rounded-xl bg-line focus-within:bg-primaryBottom focus-within:ring-1 focus-within:ring-highlight">
                    {showRecipient && recipient ? (
                        <div
                            className={classNames(
                                'pointer-events-none absolute left-0 top-0 flex w-full cursor-text p-4 duration-100',
                                {
                                    'opacity-0': isFocusingAddressInput,
                                },
                            )}
                        >
                            <RecipientItem {...(omit(recipient, 'handle', 'tags') as RecipientItemProps)} />
                        </div>
                    ) : null}
                    <label
                        htmlFor="send-transaction-recipient"
                        className={classNames('flex w-full min-w-0 cursor-text items-center p-4 pr-0 duration-100', {
                            'opacity-0': !!showRecipient && !isFocusingAddressInput,
                        })}
                    >
                        <div className="flex size-9 items-center justify-center rounded-lg border bg-primaryBottom">
                            <WalletIcon width={24} height={24} className="text-third" />
                        </div>
                        <textarea
                            id="send-transaction-recipient"
                            {...register('to', {
                                required: true,
                                onBlur() {
                                    setIsFocusingAddressInput(false);
                                },
                            })}
                            onFocus={() => setIsFocusingAddressInput(true)}
                            className="no-scrollbar max-h-9 min-h-[18px] flex-1 resize-none border-none bg-transparent p-0 pl-3 text-medium font-medium leading-[18px] text-main placeholder:text-second focus:!shadow-none focus:!outline-none focus:!ring-transparent"
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck="false"
                            placeholder={t`Enter or search for a recipient wallet`}
                        />
                    </label>
                    <ClickableButton
                        onClick={() =>
                            router.navigate({
                                to: RoutePath.SearchRecipients,
                                search: isValidAddress(to)
                                    ? sendSearch
                                    : {
                                          ...sendSearch,
                                          keyword: to || '',
                                      },
                            })
                        }
                        type="button"
                        className="relative z-10 flex h-full items-center justify-center p-4 pl-0"
                    >
                        <span className="flex size-9 items-center justify-center">
                            <SearchIcon width={18} height={18} />
                        </span>
                    </ClickableButton>
                </div>
                {recipient && isSocialRecipient(recipient) && isSameAddress(recipient.address, to) ? (
                    <div className="flex items-center space-x-3 rounded-2xl border border-current p-3 text-left text-[13px] font-medium leading-5 text-warn">
                        <InfoIcon width={24} height={24} className="shrink-0" />
                        <div>
                            <Trans>
                                Wallet addresses linked to social accounts may change or be inaccurate. Always verify
                                before sending.
                            </Trans>
                        </div>
                    </div>
                ) : null}
                <div className="text-sm font-medium">
                    <Trans>Amount</Trans>
                </div>
                <div className="flex w-full flex-col gap-3">
                    <label
                        htmlFor="send-transaction-amount"
                        className="flex cursor-text items-center rounded-xl bg-line p-4 pl-2 duration-100 focus-within:bg-primaryBottom focus-within:ring-1 focus-within:ring-highlight"
                    >
                        <input
                            id="send-transaction-amount"
                            type="text"
                            {...register('amount', {
                                required: true,
                                onChange(e) {
                                    const normalized = normalizeDecimalInput(e.target.value, {
                                        maxDecimals: token.decimals,
                                        min: 0,
                                    });
                                    if (normalized !== e.target.value) {
                                        setValue('amount', normalized, { shouldValidate: true });
                                    }
                                },
                            })}
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck="false"
                            inputMode="decimal"
                            className="no-spinner h-9 flex-1 border-none bg-transparent p-0 pl-3 text-medium text-main placeholder:font-normal placeholder:text-second focus:!shadow-none focus:!outline-none focus:!ring-transparent"
                            placeholder={t`Enter amount`}
                        />
                    </label>
                    {/* 4 equal pills under the amount card (Figma 2290:6245), mirroring the Transfer footer. */}
                    <div className="flex items-center justify-between gap-3">
                        {QUICK_AMOUNT_RATES.map((rate) => (
                            <ClickableButton
                                key={rate}
                                onClick={() => pickQuickAmount(rate)}
                                loading={isLoadingAvailableBalance}
                                onlyLoading
                                type="button"
                                className="h-11 flex-1 rounded-full bg-line text-medium font-semibold text-highlight duration-75 active:scale-95 active:bg-primaryBottom"
                            >
                                {rate === 1 ? <Trans>Max</Trans> : `${rate * 100}%`}
                            </ClickableButton>
                        ))}
                    </div>
                </div>
                <div className="flex h-[18px] w-full flex-row justify-between whitespace-nowrap text-sm leading-[18px]">
                    <div className="font-normal text-second">
                        <Trans>Network cost</Trans>
                    </div>
                    <div className="flex items-center gap-1 font-medium">
                        {isEstimatingGas ? (
                            <LoadingIcon size={14} />
                        ) : estimatedGas ? (
                            <>
                                {renderShrankPrice(formatPrice(estimatedGas.amount) ?? '-')} ${estimatedGas.symbol} ≈ $
                                {renderShrankPrice(formatPrice(estimatedGas.usd) ?? '-')}
                            </>
                        ) : estimateGasError ? (
                            <ClickableButton
                                className="flex items-center gap-1 text-second"
                                onClick={() => refetchEstimateGas()}
                                type="button"
                            >
                                -
                                <RefreshCcw size={14} />
                            </ClickableButton>
                        ) : (
                            '-'
                        )}
                    </div>
                </div>
            </div>
            <div className="w-full shrink-0">
                <ActionButton
                    className="h-10 w-full rounded-lg"
                    type="submit"
                    loading={isSending}
                    disabled={!sendSupported || !!validatedResult?.error || isValidating || !to || !amount || !token}
                >
                    <span className="text-medium">
                        {!sendSupported ? (
                            <Trans>Coming soon</Trans>
                        ) : unresolvedDomain === to ? (
                            <Trans>This domain could not be resolved</Trans>
                        ) : (
                            (validatedResult?.error ?? <Trans>Send</Trans>)
                        )}
                    </span>
                </ActionButton>
            </div>
        </form>
    );
}
