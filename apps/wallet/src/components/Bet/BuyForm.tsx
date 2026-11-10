import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import type { TokenAsset } from '@dimensiondev/types/firefly';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { formatPriceToCents } from '@dimensiondev/utils/formatPriceToCents';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { safe } from '@dimensiondev/web3/numbers';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { type Address, erc20Abi, parseUnits } from 'viem';
import { polygon } from 'viem/chains';
import { type Config, type Connection, useConfig, useConnection, useConnections } from 'wagmi';
import { simulateContract, waitForTransactionReceipt, writeContract } from 'wagmi/actions';

import { BetAmountStepper } from '#/components/Bet/BetAmountStepper.js';
import { BetLimitExpirationField } from '#/components/Bet/BetLimitExpirationField.js';
import { BetLimitPriceCentsInput } from '#/components/Bet/BetLimitPriceCentsInput.js';
import { QuickBuyConfirmDialog } from '#/components/Bet/QuickBuyConfirmDialog.js';
import { useSyncLimitPriceCents } from '#/components/Bet/useSyncLimitPriceCents.js';
import { Button } from '#/components/Button.js';
import { RestrictedRegionButton } from '#/components/Geoblock/RestrictedRegionButton.js';
import { InsufficientGasError } from '#/constants/error.js';
import { P_USDC_POLYGON_ADDRESS } from '#/constants/ethereum.js';
import { meetsPolymarketMarketBuyMinimum } from '#/constants/polymarket.js';
import type { BetOrderDraft } from '#/helpers/betEventSearch.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { formatTokenFromFireflyTokenAsset } from '#/helpers/formatTokenFromFireflyTokenAsset.js';
import { getBetDepositShortfall } from '#/helpers/getBetDepositShortfall.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { getLimitPriceCentsInputConfig } from '#/helpers/getLimitPriceCentsInputConfig.js';
import { normalizeBetInput } from '#/helpers/normalizeBetInput.js';
import { type BetLimitExpirationRule, expirationRuleToAnalyticsValue } from '#/helpers/polymarketExpiration.js';
import {
    computePolymarketMarketBuyFeeUsd,
    computePolymarketMarketBuyMaxInputUsd,
    parsePolymarketTakerFeeRate,
} from '#/helpers/polymarketTakerFee.js';
import { switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import type { Token } from '#/providers/types/Transfer.js';
import { getBetsAvailableUSDQueryOptions } from '#/queries/firefly/getBetsAvailableUSDQueryOptions.js';
import { getPolymarketToWinAmountQueryOptions } from '#/queries/firefly/getPolymarketToWinAmountQueryOptions.js';
import { getPolymarketWithdrawableAmountQueryOptions } from '#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js';
import { getMultiChainTokensQuery } from '#/queries/firefly/multiChainTokens.js';
import { getPolymarketUserValueQueryOptions } from '#/queries/polymarket/getPolymarketUserValueQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { store } from '#/store/index.js';

const POLYMARKET_QUOTE_POLL_MS = 3000;
const POLYMARKET_DEPOSIT_POLL_MS = 10_000;

function useWalletUsdcPolBalance() {
    const { address } = useConnection();
    const { data: walletUsdcBalance = 0 } = useQuery({
        ...getMultiChainTokensQuery(address ? [address as Address] : [], [polygon.id]),
        enabled: Boolean(address),
        select(data: { tokenAssets?: TokenAsset[] } | null | undefined): number {
            const tokens = (data?.tokenAssets ?? []).map((x: TokenAsset) => formatTokenFromFireflyTokenAsset(x));
            const usdc = tokens.find((t: Token) => isSameAddress(String(t.id), P_USDC_POLYGON_ADDRESS));
            return usdc?.amount ?? 0;
        },
    });
    return walletUsdcBalance;
}

async function topUpBetsAccountFromWallet(params: {
    config: Config;
    wallet: Connection;
    fromAddress: Address;
    proxyAddress: Address;
    topUpUsd: BigNumber;
}) {
    const { config, wallet, fromAddress, proxyAddress, topUpUsd } = params;
    if (topUpUsd.lte(0)) return;

    const connector = wallet.connector;
    await switchEvmConnectorChain(connector, polygon.id);

    const parsedValue = parseUnits(topUpUsd.decimalPlaces(6, BigNumber.ROUND_CEIL).toFixed(6), 6);

    const transferCall = {
        abi: erc20Abi,
        address: P_USDC_POLYGON_ADDRESS as Address,
        functionName: 'transfer' as const,
        args: [proxyAddress, parsedValue] as const,
        chainId: polygon.id,
    };

    const { request } = await simulateContract(config, transferCall);

    let gas: bigint | undefined;
    try {
        const client = createWagmiPublicClient(polygon.id, resolvePublicRpcUrl(polygon.id));
        const estimated = await client.estimateContractGas({
            ...transferCall,
            account: fromAddress,
        });
        gas = (estimated * 120n) / 100n;
    } catch (error) {
        // gas=undefined skips the insufficient-gas guard below — surface the cause.
        captureException(ExceptionId.RUNTIME_ERROR, error, {
            handler: 'BuyForm',
            op: 'estimateContractGas',
            chain: 'polygon',
        });
        gas = undefined;
    }

    if (gas) {
        const client = createWagmiPublicClient(polygon.id, resolvePublicRpcUrl(polygon.id));
        const [gasPrice, nativeBalance] = await Promise.all([
            client.getGasPrice(),
            client.getBalance({ address: fromAddress }),
        ]);
        const fee = gas * gasPrice;
        if (nativeBalance < fee) {
            throw new InsufficientGasError();
        }
    }

    const txHash = await writeContract(config, {
        ...request,
        gas: gas ?? request.gas,
    });
    await waitForTransactionReceipt(config, {
        hash: txHash,
        chainId: polygon.id,
    });
}

function useQuickBuyAction(params: {
    proxyAddress: Address | null;
    topUpUsd: BigNumber;
    submitDisabled?: boolean;
    loading?: boolean;
    onPlaceOrder: () => Promise<unknown> | void;
}) {
    const { proxyAddress, topUpUsd, submitDisabled, loading, onPlaceOrder } = params;
    const config = useConfig();
    const { address } = useConnection();
    const connections = useConnections();
    const queryClient = useQueryClient();
    const isSubmittingRef = useRef(false);
    const [isQuickBuying, setIsQuickBuying] = useState(false);

    const embeddedWallet = useMemo(() => connections.find((c) => c.connector.id === PRIVY_CONNECTOR_ID), [connections]);

    const runQuickBuy = useCallback(async () => {
        if (submitDisabled) return;
        if (isSubmittingRef.current || loading || isQuickBuying) return;
        if (!address || !embeddedWallet || !proxyAddress)
            return enqueueErrorMessage(<Trans>Unable to add funds to predictions account.</Trans>);

        isSubmittingRef.current = true;

        try {
            setIsQuickBuying(true);
            store.set(showEmbeddedWalletUIAtom, false);

            try {
                await topUpBetsAccountFromWallet({
                    config,
                    wallet: embeddedWallet,
                    fromAddress: address as Address,
                    proxyAddress,
                    topUpUsd,
                });

                // Refresh Home balances (Available + Portfolio) after top-up.
                await Promise.all([
                    queryClient.refetchQueries({
                        queryKey: getPolymarketWithdrawableAmountQueryOptions(proxyAddress).queryKey,
                    }),
                    queryClient.refetchQueries({
                        queryKey: getPolymarketUserValueQueryOptions(proxyAddress).queryKey,
                    }),
                    queryClient.refetchQueries({
                        queryKey: getBetsAvailableUSDQueryOptions(proxyAddress).queryKey,
                    }),
                ]);
            } catch (error: unknown) {
                const { message: userHint, details } = getUserFacingErrorMessage(error);
                return enqueueErrorMessage(<Trans>Unable to add funds to predictions account.</Trans>, {
                    description: userHint || details,
                });
            } finally {
                store.set(showEmbeddedWalletUIAtom, true);
            }

            return await onPlaceOrder();
        } finally {
            setIsQuickBuying(false);
            isSubmittingRef.current = false;
        }
    }, [
        address,
        embeddedWallet,
        config,
        isQuickBuying,
        loading,
        onPlaceOrder,
        proxyAddress,
        queryClient,
        submitDisabled,
        topUpUsd,
    ]);

    return { runQuickBuy, isQuickBuying };
}

/** What the order funnel events (#11605) share for one buy form. */
interface BetFormTelemetry extends Record<string, unknown> {
    event_slug?: string;
    event_title?: string;
    market_slug?: string;
    market_title?: string;
    market_group_item_name?: string;
    market_outcome: string;
    proxy_wallet_address: string;
    order_type: 'market' | 'limit';
}

/** Reports the first amount the user enters on this form; a draft restored after a deposit does not count. */
function useBetAmountInputTelemetry(value: string, restoredValue: string | undefined, telemetry: BetFormTelemetry) {
    const reportedRef = useRef(false);
    const telemetryRef = useRef(telemetry);
    telemetryRef.current = telemetry;
    useEffect(() => {
        if (reportedRef.current || !value || value === restoredValue || !BigNumber(value).gt(0)) return;
        reportedRef.current = true;
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_AMOUNT_INPUT, telemetryRef.current);
    }, [restoredValue, value]);
}

function BetDepositAction({
    shortfall,
    onDeposit,
    telemetry,
}: {
    shortfall: BigNumber;
    onDeposit: () => void;
    telemetry: BetFormTelemetry;
}) {
    const shortfallUsd = shortfall.toFixed(2);
    const viewRef = useRef({ ...telemetry, shortfall_usd: shortfallUsd });
    useEffect(() => {
        // Once each time the gate appears, with the shortfall it first showed.
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_DEPOSIT_GATE_VIEW, viewRef.current);
    }, []);
    const handleDeposit = () => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_DEPOSIT_GATE_CLICK, {
            ...telemetry,
            shortfall_usd: shortfallUsd,
        });
        onDeposit();
    };
    return (
        <>
            <div className="text-center text-small text-second">
                <Trans>
                    You need {formatTokenUSD(shortfall.toString(), { minDisplay: 0.01 })} more to place this order.
                </Trans>
            </div>
            <Button variant="primary" size="lg" className="h-12 w-full rounded-full" onClick={handleDeposit}>
                <Trans>Deposit to trade</Trans>
            </Button>
        </>
    );
}

export function BuyMarketForm({
    proxyAddress,
    outcome,
    tokenId,
    defaultAmount,
    onSubmit,
    onDeposit,
    fundingPending,
    loading,
    submitDisabled,
    geoRestricted,
    feesEnabled,
    feeSchedule,
    outcomeAvgPriceForFee,
    telemetryContext,
}: {
    /** `null`: no predict account yet; it is created when the user reaches a deposit. */
    proxyAddress: Address | null;
    outcome: string;
    tokenId: string;
    /** What the form held before leaving for a deposit. */
    defaultAmount?: string;
    onSubmit: (amount: string) => Promise<unknown> | void;
    onDeposit: (draft: BetOrderDraft) => void;
    /** A deposit started here may still land, so the balance keeps refreshing. */
    fundingPending?: boolean;
    loading?: boolean;
    submitDisabled?: boolean;
    geoRestricted?: boolean;
    feesEnabled?: boolean | null;
    feeSchedule?: { rate?: number | null } | null;
    /** Gamma outcome price (0–1) for fee math; mirrors Android `conditionOutcomes` price. */
    outcomeAvgPriceForFee?: number;
    telemetryContext?: {
        event_slug: string;
        event_title: string;
        market_slug: string;
        market_title: string;
        market_group_item_name?: string;
    };
}) {
    const { data: availableAmount } = useSuspenseQuery({
        ...getBetsAvailableUSDQueryOptions(proxyAddress),
        refetchInterval: proxyAddress && fundingPending ? POLYMARKET_DEPOSIT_POLL_MS : false,
    });
    const isLoadingAvailableAmount = false;
    const walletUsdcBalance = useWalletUsdcPolBalance();

    const form = useForm<{ amount: string }>({
        defaultValues: { amount: defaultAmount ?? '' },
        mode: 'onChange',
    });
    const amount = form.watch('amount');
    const amountBN = safe(amount, 0);
    const funnelTelemetry: BetFormTelemetry = {
        ...telemetryContext,
        market_outcome: outcome,
        proxy_wallet_address: proxyAddress ?? '',
        order_type: 'market',
    };
    useBetAmountInputTelemetry(amount, defaultAmount, funnelTelemetry);

    const feeRate = useMemo(() => parsePolymarketTakerFeeRate(feesEnabled, feeSchedule), [feesEnabled, feeSchedule]);
    const avgPriceForFee =
        typeof outcomeAvgPriceForFee === 'number' &&
        Number.isFinite(outcomeAvgPriceForFee) &&
        outcomeAvgPriceForFee > 0 &&
        outcomeAvgPriceForFee < 1
            ? outcomeAvgPriceForFee
            : 0.5;
    const takerFeeUsd = useMemo(() => {
        if (!amountBN.isFinite() || amountBN.lte(0)) return BigNumber(0);
        return computePolymarketMarketBuyFeeUsd(amountBN, feeRate, avgPriceForFee);
    }, [amountBN, avgPriceForFee, feeRate]);
    const totalSpendUsd = amountBN.plus(takerFeeUsd);

    const debouncedAmount = useDebouncedValue(amount, 300);
    const shouldPollQuote = safe(debouncedAmount, 0).gt(0);
    const { data: toWin, isLoading: isLoadingToWin } = useQuery({
        ...getPolymarketToWinAmountQueryOptions('BUY', tokenId, debouncedAmount),
        refetchInterval: shouldPollQuote ? POLYMARKET_QUOTE_POLL_MS : false,
    });

    const betsBalance = BigNumber(availableAmount || 0);
    const totalBalance = betsBalance.plus(walletUsdcBalance || 0);
    const isOverTotalBalance = totalSpendUsd.gt(totalBalance);
    const isOverBetsBalance = totalSpendUsd.gt(betsBalance);
    const isLessThanMinimum = Boolean(amount) && !meetsPolymarketMarketBuyMinimum(amountBN.toNumber());
    const inputValid = amountBN.gt(0);
    const canNormalBuy = inputValid && !isOverBetsBalance && !isLessThanMinimum;
    const canQuickBuy = Boolean(proxyAddress) && inputValid && !isOverTotalBalance && !isLessThanMinimum;
    const showQuickBuyButtons = canQuickBuy && !canNormalBuy;
    const depositShortfall =
        inputValid && !isLessThanMinimum && !submitDisabled
            ? getBetDepositShortfall({
                  spendUsd: totalSpendUsd,
                  betsBalance,
                  walletBalance: BigNumber(walletUsdcBalance || 0),
                  hasAccount: Boolean(proxyAddress),
              })
            : null;
    const [quickBuyConfirmOpen, setQuickBuyConfirmOpen] = useState(false);

    const { runQuickBuy, isQuickBuying } = useQuickBuyAction({
        proxyAddress,
        topUpUsd: BigNumber.max(0, totalSpendUsd.minus(betsBalance)),
        submitDisabled,
        loading,
        onPlaceOrder: () => onSubmit(amount),
    });

    const runNormalBuy = useCallback(async () => {
        if (submitDisabled) return;
        if (loading || isQuickBuying) return;
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_BUY_CLICK, {
            ...(telemetryContext || {}),
            market_outcome: outcome,
            proxy_wallet_address: proxyAddress ?? '',
            order_type: 'market',
            shares: String(toWin?.win_amount ?? ''),
            avg_price: String(toWin?.avg_price ?? ''),
            amount_usd: amount,
        });
        return onSubmit(amount);
    }, [amount, isQuickBuying, loading, onSubmit, submitDisabled, telemetryContext, outcome, proxyAddress, toWin]);

    const handleQuickBuyOpen = useCallback(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_QUICK_BUY_OPEN_SUCCESS, {
            ...(telemetryContext || {}),
            market_outcome: outcome,
            proxy_wallet_address: proxyAddress ?? '',
            order_type: 'market',
        });
        setQuickBuyConfirmOpen(true);
    }, [telemetryContext, outcome, proxyAddress]);

    return (
        <div className="flex w-full flex-1 flex-col">
            <Controller
                control={form.control}
                name="amount"
                render={({ field }) => (
                    <div className="flex w-full flex-1 flex-col items-center justify-center">
                        <BetAmountStepper
                            value={field.value ? `$${field.value}` : ''}
                            onChange={(e) => {
                                const value = e.target.value;
                                return field.onChange(value === '$' ? '' : normalizeBetInput(value, 'usd'));
                            }}
                            onDecrease={() => {
                                const n = safe(field.value, 0);
                                field.onChange(normalizeBetInput(BigNumber.max(0, n.minus(1)).toString(), 'usd'));
                            }}
                            onIncrease={() => {
                                const n = safe(field.value, 0);
                                field.onChange(normalizeBetInput(BigNumber.max(0, n.plus(1)).toString(), 'usd'));
                            }}
                            decreaseDisabled={BigNumber(field.value || 0).lte(0)}
                            inputProps={{
                                placeholder: '$0',
                            }}
                            inputClassName={cn({
                                'text-danger': isOverTotalBalance || isLessThanMinimum,
                            })}
                        />
                        <Skeleton className="h-5 w-full max-w-[100px]" isLoading={isLoadingAvailableAmount}>
                            {availableAmount ? (
                                <div className="h-5 w-full text-center text-sm text-second">
                                    <Trans>{formatTokenUSD(availableAmount, { minDisplay: 0.01 })} available</Trans>
                                </div>
                            ) : null}
                        </Skeleton>
                    </div>
                )}
            />
            <div className="w-full space-y-4 p-4">
                <div className="flex justify-between px-2">
                    <div>
                        <div className="text-lg font-bold text-main">
                            <Trans>To win</Trans>
                        </div>
                        <div className="flex h-5 items-center gap-1 text-small leading-5 text-second">
                            <span>
                                <Trans>Avg. Price</Trans>
                            </span>
                            <Skeleton className="h-5 w-24" isLoading={isLoadingToWin}>
                                <div className="h-5">{formatPriceToCents(toWin?.avg_price ?? 0)}</div>
                            </Skeleton>
                        </div>
                    </div>
                    <div className="text-lg font-bold text-success">
                        <Skeleton className="h-5 w-24" isLoading={isLoadingToWin}>
                            <div>{formatTokenUSD(toWin?.win_amount ?? 0, { minDisplay: 0.01 })}</div>
                        </Skeleton>
                    </div>
                </div>
                {takerFeeUsd.gt(0) ? (
                    <div className="flex justify-between px-2 text-small text-second">
                        <span>
                            <Trans>Est. fee</Trans>
                        </span>
                        <span>{formatTokenUSD(takerFeeUsd.toString(), { minDisplay: 0.01 })}</span>
                    </div>
                ) : null}
                <div className="flex items-center justify-between gap-3">
                    {[1, 20, 100, 'Max'].map((price) => (
                        <button
                            key={price}
                            className={cn(
                                'h-8 min-w-[70px] rounded-full bg-lightBg px-4 text-center font-semibold leading-8 duration-75 active:scale-95 active:bg-main/10',
                                {
                                    'text-highlight': price === 'Max',
                                },
                            )}
                            onClick={() => {
                                if (price === 'Max') {
                                    const next = computePolymarketMarketBuyMaxInputUsd(
                                        availableAmount || 0,
                                        feeRate,
                                        avgPriceForFee,
                                    );
                                    form.setValue('amount', next, {
                                        shouldDirty: true,
                                        shouldTouch: true,
                                        shouldValidate: true,
                                    });
                                    return;
                                }
                                const n = safe(amount, 0);
                                const next = normalizeBetInput(n.plus(price).toString(), 'usd');
                                form.setValue('amount', next, {
                                    shouldDirty: true,
                                    shouldTouch: true,
                                    shouldValidate: true,
                                });
                            }}
                        >
                            {price === 'Max' ? <Trans>Max</Trans> : `+$${price}`}
                        </button>
                    ))}
                </div>
                {geoRestricted ? (
                    <RestrictedRegionButton className="h-12 w-full rounded-full opacity-50" />
                ) : depositShortfall ? (
                    <BetDepositAction
                        shortfall={depositShortfall}
                        onDeposit={() => onDeposit({ amount })}
                        telemetry={funnelTelemetry}
                    />
                ) : showQuickBuyButtons ? (
                    <>
                        <Button
                            variant="outline"
                            size="lg"
                            className="h-12 w-full rounded-full"
                            disabled={Boolean(submitDisabled) || !canQuickBuy || isQuickBuying || loading}
                            loading={isQuickBuying}
                            onClick={handleQuickBuyOpen}
                        >
                            <LightningIcon width={18} height={18} className="shrink-0" />
                            <Trans>Quick Buy</Trans>
                        </Button>

                        <QuickBuyConfirmDialog
                            open={quickBuyConfirmOpen}
                            onOpenChange={setQuickBuyConfirmOpen}
                            outcome={outcome}
                            predictWalletPayUsd={BigNumber.min(betsBalance, totalSpendUsd)}
                            fireflyWalletPayUsd={BigNumber.max(
                                0,
                                totalSpendUsd.minus(BigNumber.min(betsBalance, totalSpendUsd)),
                            )}
                            fireflyWalletAvailableUsd={walletUsdcBalance || 0}
                            totalUsd={totalSpendUsd}
                            confirmDisabled={Boolean(submitDisabled) || !canQuickBuy}
                            confirming={isQuickBuying}
                            onConfirm={async () => {
                                setQuickBuyConfirmOpen(false);
                                await runQuickBuy();
                            }}
                            telemetryContext={
                                telemetryContext
                                    ? {
                                          ...telemetryContext,
                                          market_outcome: outcome,
                                          proxy_wallet_address: proxyAddress ?? '',
                                          order_type: 'market',
                                          shares: String(toWin?.win_amount ?? ''),
                                          avg_price: String(toWin?.avg_price ?? ''),
                                      }
                                    : undefined
                            }
                        />
                    </>
                ) : (
                    <Button
                        variant="primary"
                        size="lg"
                        className="h-12 w-full rounded-full"
                        disabled={
                            Boolean(submitDisabled) || !inputValid || isLessThanMinimum || isOverTotalBalance || loading
                        }
                        loading={loading}
                        onClick={runNormalBuy}
                    >
                        {isLessThanMinimum ? (
                            <Trans>Minimum $2 required</Trans>
                        ) : isOverTotalBalance ? (
                            <Trans>Insufficient Balance</Trans>
                        ) : (
                            <Trans>Buy {outcome}</Trans>
                        )}
                    </Button>
                )}
            </div>
        </div>
    );
}

export function BuyLimitForm({
    proxyAddress,
    outcome,
    tokenId,
    defaultLimitPrice,
    orderPriceMinTickSize,
    expiration,
    onExpirationChange,
    defaultShares,
    onSubmit,
    onDeposit,
    fundingPending,
    loading,
    submitDisabled,
    geoRestricted,
    telemetryContext,
}: {
    /** `null`: no predict account yet; it is created when the user reaches a deposit. */
    proxyAddress: Address | null;
    outcome: string;
    tokenId: string;
    defaultLimitPrice?: string | number | null;
    orderPriceMinTickSize?: number | null;
    expiration: BetLimitExpirationRule;
    onExpirationChange: (rule: BetLimitExpirationRule) => void;
    /** What the form held before leaving for a deposit. */
    defaultShares?: string;
    onSubmit: (params: { shares: number; limitPrice: number }) => Promise<unknown> | void;
    onDeposit: (draft: BetOrderDraft) => void;
    /** A deposit started here may still land, so the balance keeps refreshing. */
    fundingPending?: boolean;
    loading?: boolean;
    submitDisabled?: boolean;
    geoRestricted?: boolean;
    telemetryContext?: {
        event_slug: string;
        event_title: string;
        market_slug: string;
        market_title: string;
        market_group_item_name?: string;
    };
}) {
    const { data: availableAmount } = useSuspenseQuery({
        ...getBetsAvailableUSDQueryOptions(proxyAddress),
        refetchInterval: proxyAddress && fundingPending ? POLYMARKET_DEPOSIT_POLL_MS : false,
    });
    const isLoadingAvailableAmount = false;
    const walletUsdcBalance = useWalletUsdcPolBalance();

    const form = useForm<{ limitPriceCents: string; shares: string }>({
        defaultValues: { limitPriceCents: '', shares: defaultShares ?? '' },
        mode: 'onChange',
    });

    useSyncLimitPriceCents(form, { defaultLimitPrice, tokenId, orderPriceMinTickSize });
    const limitPriceCfg = useMemo(() => getLimitPriceCentsInputConfig(orderPriceMinTickSize), [orderPriceMinTickSize]);

    const { register, control } = form;
    const sharesRegister = register('shares', {
        setValueAs: (v) => normalizeBetInput(String(v ?? ''), 'shares'),
    });

    const limitPriceCents = form.watch('limitPriceCents');
    const shares = form.watch('shares') ?? '';
    const funnelTelemetry: BetFormTelemetry = {
        ...telemetryContext,
        market_outcome: outcome,
        proxy_wallet_address: proxyAddress ?? '',
        order_type: 'limit',
    };
    useBetAmountInputTelemetry(shares, defaultShares, funnelTelemetry);

    const limitPriceDollars = BigNumber(limitPriceCents || 0).div(100);

    const p = limitPriceDollars;
    const betsBalance = BigNumber(availableAmount || 0);
    const totalBalance = betsBalance.plus(walletUsdcBalance || 0);

    const sharesBN = BigNumber(shares || 0);

    const total = sharesBN.times(limitPriceDollars);
    const totalUSD = total.isFinite() ? total : BigNumber(0);

    const isOverTotalBalance = totalUSD.isFinite() ? totalUSD.gt(totalBalance) : false;
    const isOverBetsBalance = totalUSD.isFinite() ? totalUSD.gt(betsBalance) : false;

    const sharesNum = Number.isFinite(Number(shares)) && Number(shares) > 0 ? Number(shares) : 0;

    const limitPriceNum =
        Number.isFinite(limitPriceDollars.toNumber()) && limitPriceDollars.toNumber() > 0
            ? limitPriceDollars.toNumber()
            : 0;

    const { data: winAmount, isLoading: isLoadingWinAmount } = useQuery({
        ...getPolymarketToWinAmountQueryOptions('BUY', tokenId!, sharesNum, {
            isLimit: true,
            limitPrice: limitPriceNum,
        }),
        enabled: Boolean(tokenId) && sharesNum > 0 && limitPriceNum > 0,
        refetchInterval: Boolean(tokenId) && sharesNum > 0 && limitPriceNum > 0 ? POLYMARKET_QUOTE_POLL_MS : false,
        select(res) {
            return res.win_amount;
        },
    });

    const meetsMinimum = totalUSD.gt(0);
    const inputValid =
        sharesBN.isFinite() && sharesBN.gt(0) && limitPriceDollars.gt(0) && limitPriceDollars.lt(1) && meetsMinimum;
    const canQuickBuy = Boolean(proxyAddress) && inputValid && !isOverTotalBalance;
    const canNormalBuy =
        sharesBN.isFinite() &&
        sharesBN.gt(0) &&
        !isOverBetsBalance &&
        limitPriceDollars.gt(0) &&
        limitPriceDollars.lt(1) &&
        meetsMinimum;
    const showQuickBuyButtons = canQuickBuy && !canNormalBuy;
    const depositShortfall =
        inputValid && !submitDisabled
            ? getBetDepositShortfall({
                  spendUsd: totalUSD,
                  betsBalance,
                  walletBalance: BigNumber(walletUsdcBalance || 0),
                  hasAccount: Boolean(proxyAddress),
              })
            : null;
    const [quickBuyConfirmOpen, setQuickBuyConfirmOpen] = useState(false);

    const { runQuickBuy, isQuickBuying } = useQuickBuyAction({
        proxyAddress,
        topUpUsd: BigNumber.max(0, totalUSD.minus(betsBalance)),
        submitDisabled,
        loading,
        onPlaceOrder: () =>
            onSubmit({
                shares: Number(shares),
                limitPrice: limitPriceDollars.toNumber(),
            }),
    });

    const runNormalBuy = useCallback(async () => {
        if (submitDisabled) return;
        if (loading || isQuickBuying) return;
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_BUY_CLICK, {
            ...(telemetryContext || {}),
            market_outcome: outcome,
            proxy_wallet_address: proxyAddress ?? '',
            order_type: 'limit',
            shares,
            avg_price: String(limitPriceDollars.isFinite() ? limitPriceDollars.toString() : ''),
            amount_usd: totalUSD.isFinite() ? totalUSD.toString() : '',
            expiration: expirationRuleToAnalyticsValue(expiration),
        });
        return onSubmit({
            shares: Number(shares),
            limitPrice: limitPriceDollars.toNumber(),
        });
    }, [
        isQuickBuying,
        limitPriceDollars,
        loading,
        onSubmit,
        shares,
        submitDisabled,
        telemetryContext,
        outcome,
        proxyAddress,
        totalUSD,
        expiration,
    ]);

    const handleQuickBuyOpen = useCallback(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_QUICK_BUY_OPEN_SUCCESS, {
            ...(telemetryContext || {}),
            market_outcome: outcome,
            proxy_wallet_address: proxyAddress ?? '',
            order_type: 'limit',
        });
        setQuickBuyConfirmOpen(true);
    }, [telemetryContext, outcome, proxyAddress]);

    function setSharesByDelta(delta: BigNumber.Value | 'max') {
        if (delta === 'max') {
            // "Max" should match the "Available" amount shown (prediction wallet / bets balance).
            // Only fall back to total balance when bets balance is zero, so users can still Quick Buy easily.
            const balance = betsBalance.gt(0) ? betsBalance : BigNumber(totalBalance || 0);
            const maxShares =
                balance.gt(0) && p.isFinite() && p.gt(0)
                    ? balance.div(p).decimalPlaces(2, BigNumber.ROUND_FLOOR)
                    : BigNumber(0);
            const v = normalizeBetInput(maxShares.toString(), 'shares');
            form.setValue('shares', v, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
            return;
        }
        const base = sharesBN.isFinite() ? sharesBN : BigNumber(0);
        const next = BigNumber.max(0, base.plus(delta)).decimalPlaces(2, BigNumber.ROUND_FLOOR);
        form.setValue('shares', normalizeBetInput(next.toString(), 'shares'), {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
    }

    return (
        <div className="flex w-full flex-1 flex-col">
            <div className="flex w-full flex-col gap-6 pt-6">
                <div className="flex w-full items-center justify-between px-4">
                    <div className="flex flex-col items-start justify-center">
                        <div className="text-base font-semibold leading-6 text-main">
                            <Trans>Limit Price</Trans>
                        </div>
                        <Skeleton className="h-[18px] w-full max-w-[100px]" isLoading={isLoadingAvailableAmount}>
                            <div className="h-[18px] text-small font-normal leading-[18px] text-second">
                                {availableAmount ? (
                                    <Trans>Available {formatTokenUSD(availableAmount, { minDisplay: 0.01 })}</Trans>
                                ) : null}
                            </div>
                        </Skeleton>
                    </div>
                    <Controller
                        name="limitPriceCents"
                        control={control}
                        render={({ field }) => {
                            return (
                                <BetLimitPriceCentsInput
                                    value={field.value ?? ''}
                                    onChange={field.onChange}
                                    step={limitPriceCfg.step}
                                    maxDecimals={limitPriceCfg.maxDecimals}
                                    max={limitPriceCfg.max}
                                />
                            );
                        }}
                    />
                </div>

                <div className="flex w-full flex-col items-end gap-4 px-4">
                    <div className="flex w-full items-center justify-between">
                        <div className="text-base font-semibold leading-6 text-main">
                            <Trans>Shares</Trans>
                        </div>
                        <div className="flex h-12 w-[180px] items-center justify-center rounded-lg border border-line bg-transparent px-2 py-2.5">
                            <input
                                type="number"
                                inputMode="decimal"
                                min={0}
                                {...sharesRegister}
                                autoComplete="off"
                                className={cn(
                                    'ring-none w-full appearance-none border-none bg-transparent text-center text-lg font-bold tabular-nums leading-6 outline-none focus:ring-0',
                                    {
                                        'text-danger': isOverTotalBalance,
                                        'text-second': sharesBN.isZero(),
                                        'text-main': !sharesBN.isZero(),
                                    },
                                )}
                                placeholder="0"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-start gap-2">
                        {[
                            { label: '-100', delta: -100 },
                            { label: '-10', delta: -10 },
                            { label: '+10', delta: 10 },
                            { label: '+100', delta: 100 },
                            { label: <Trans>Max</Trans>, delta: 'max' as const },
                        ].map((x) => (
                            <button
                                key={x.delta}
                                className={cn(
                                    'flex items-center justify-center gap-2.5 rounded-lg border border-line bg-transparent p-2 active:scale-95',
                                    x.delta === 'max' ? 'text-highlight' : 'text-main',
                                )}
                                onClick={() => {
                                    return setSharesByDelta(x.delta);
                                }}
                            >
                                <div className="text-sm font-medium leading-4">{x.label}</div>
                            </button>
                        ))}
                    </div>
                </div>

                <BetLimitExpirationField
                    value={expiration}
                    onChange={onExpirationChange}
                    proxyWalletAddress={proxyAddress ?? ''}
                />
            </div>

            <div className="mt-auto w-full space-y-4 p-4">
                <div className="flex flex-col gap-2 px-2">
                    <div className="inline-flex w-full items-center justify-between">
                        <div className="text-center text-lg font-bold leading-6 text-main">
                            <Trans>Total</Trans>
                        </div>
                        <div className="text-center text-lg font-bold leading-6 text-main">
                            {formatTokenUSD(totalUSD.toString(), { minDisplay: 0.01 })}
                        </div>
                    </div>
                    <div className="inline-flex w-full items-center justify-between">
                        <div className="text-center text-lg font-bold leading-6 text-main">
                            <Trans>To win</Trans>
                        </div>
                        <Skeleton className="h-5 w-full max-w-24" isLoading={isLoadingWinAmount}>
                            <div
                                className={cn('text-center text-lg font-bold leading-6 text-success', {
                                    'text-second': !winAmount,
                                })}
                            >
                                {winAmount ? formatTokenUSD(winAmount, { minDisplay: 0.01 }) : '$0'}
                            </div>
                        </Skeleton>
                    </div>
                </div>

                {geoRestricted ? (
                    <RestrictedRegionButton className="h-12 w-full rounded-full opacity-50" />
                ) : depositShortfall ? (
                    <BetDepositAction
                        shortfall={depositShortfall}
                        onDeposit={() => onDeposit({ shares, limitPrice: limitPriceDollars.toString() })}
                        telemetry={funnelTelemetry}
                    />
                ) : showQuickBuyButtons ? (
                    <>
                        <Button
                            variant="outline"
                            size="lg"
                            className="h-12 w-full rounded-full"
                            disabled={Boolean(submitDisabled) || !canQuickBuy || isQuickBuying || loading}
                            loading={isQuickBuying}
                            onClick={handleQuickBuyOpen}
                        >
                            <LightningIcon width={18} height={18} className="shrink-0" />
                            <Trans>Quick Buy</Trans>
                        </Button>

                        <QuickBuyConfirmDialog
                            open={quickBuyConfirmOpen}
                            onOpenChange={setQuickBuyConfirmOpen}
                            outcome={outcome}
                            predictWalletPayUsd={BigNumber.min(betsBalance, totalUSD)}
                            fireflyWalletPayUsd={BigNumber.max(0, totalUSD.minus(BigNumber.min(betsBalance, totalUSD)))}
                            fireflyWalletAvailableUsd={walletUsdcBalance || 0}
                            totalUsd={totalUSD}
                            confirmDisabled={Boolean(submitDisabled) || !canQuickBuy}
                            confirming={isQuickBuying}
                            onConfirm={async () => {
                                setQuickBuyConfirmOpen(false);
                                await runQuickBuy();
                            }}
                            telemetryContext={
                                telemetryContext
                                    ? {
                                          ...telemetryContext,
                                          market_outcome: outcome,
                                          proxy_wallet_address: proxyAddress ?? '',
                                          order_type: 'limit',
                                          shares,
                                          avg_price: limitPriceDollars.isFinite() ? limitPriceDollars.toString() : '',
                                      }
                                    : undefined
                            }
                        />
                    </>
                ) : (
                    <Button
                        variant="primary"
                        size="lg"
                        className="h-12 w-full rounded-full"
                        disabled={
                            Boolean(submitDisabled) || !canQuickBuy || loading || isQuickBuying || isOverTotalBalance
                        }
                        loading={loading}
                        title={isOverTotalBalance ? t`Insufficient Balance` : undefined}
                        onClick={runNormalBuy}
                    >
                        {isOverTotalBalance ? <Trans>Insufficient Balance</Trans> : <Trans>Buy {outcome}</Trans>}
                    </Button>
                )}
            </div>
        </div>
    );
}
