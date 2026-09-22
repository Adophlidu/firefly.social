import { encodePerpsIntent, type PerpsIntent } from '@dimensiondev/iframe-bridge';
import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { sortPerpsOrdersNewestFirst, sortPerpsPositionsNewestFirst } from '@dimensiondev/perps/perpsAccountOrdering';
import { perpsAggregatedFillsQueryKey } from '@dimensiondev/perps/perpsAccountSubscriptions';
import { selectPerpsPositionTpslOrders } from '@dimensiondev/perps/selectPerpsPositionTpslOrders';
import { pickRawAssetCtxForCoin, resolveCoinStatic } from '@dimensiondev/perps-core';
import {
    formatPerpsBalance,
    formatPerpsPercent,
    formatPerpsPnl,
    formatPerpsPrice,
    formatPerpsReturnOnEquity,
    formatPerpsSize,
    formatPerpsUsd,
    resolvePerpsMarketIconBackground,
    resolvePerpsMarketIconUrl,
} from '@dimensiondev/perps-core/utils';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsOpenOrdersQueryOptions,
    perpsSpotAccountQueryOptions,
    perpsUserAbstractionQueryOptions,
    usePerpsClient,
    usePerpsComputedAccountValue,
    usePerpsMarkets,
} from '@dimensiondev/perps-react';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import type { ClearinghouseStateResponse, FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import BigNumber from 'bignumber.js';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';

import BackIcon from '#/assets/perps-profile/back.svg';
import BatchActionIcon from '#/assets/perps-profile/batch-action.svg';
import CoinArrowIcon from '#/assets/perps-profile/coin-arrow.svg';
import DepositIcon from '#/assets/perps-profile/deposit.svg';
import EditIcon from '#/assets/perps-profile/edit.svg';
import HistoryIcon from '#/assets/perps-profile/history-clock.svg';
import SwapIcon from '#/assets/perps-profile/swap.svg';
import TrashIcon from '#/assets/perps-profile/trash.svg';
import WithdrawIcon from '#/assets/perps-profile/withdraw.svg';
import { NavigationBar } from '#/components/NavigationBar.js';
import { computeUnifiedAccountRisk } from '#/components/Perps/computeUnifiedAccountRisk.js';
import {
    formatPerpsFundingPaymentUsd,
    formatPerpsMarginUsd,
    formatPerpsPnlUsd,
    getPerpsFundingPaymentPresentation,
} from '#/components/Perps/formatPerpsPresentation.js';
import { isClosePositionOpenOrder } from '#/components/Perps/openOrderPresentation.js';
import { openPerpsMarketOnWeb } from '#/components/Perps/openPerpsMarketOnWeb.js';
import { getPerpsAccountTab, type PerpsAccountTab } from '#/components/Perps/perpsAccountTab.js';
import { PerpsActionSheet } from '#/components/Perps/PerpsActionSheet.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/perpsCoin.js';
import { usePerpsAccountSubscriptions } from '#/components/Perps/usePerpsAccountSubscriptions.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import {
    capturePerpsActionClickAndWait,
    capturePerpsWalletEvent,
    capturePerpsWalletEventAndWait,
    isPerpsActionIntent,
} from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useCachedEvmAddress } from '#/hooks/useCachedWalletAddresses.js';

type ActionIntent = Exclude<PerpsIntent, { kind: 'account' | 'deposit' | 'withdraw' | 'place-order' }>;
type Position = ClearinghouseStateResponse['assetPositions'][number]['position'];
type OpenOrder = FrontendOpenOrdersResponse[number];

function accountValueParts(value?: string) {
    const formatted = formatPerpsBalance(value);
    if (!formatted.startsWith('$')) return null;
    const [integer, decimal = '00'] = formatted.slice(1).split('.');
    return { integer, decimal };
}

function positionMarkPrice(liveMarkPrice: string | undefined, position: Position) {
    const markPrice = new BigNumber(liveMarkPrice ?? '');
    if (markPrice.isFinite() && markPrice.gt(0)) return markPrice.toFixed();
    const size = new BigNumber(position.szi).abs();
    if (!size.gt(0)) return undefined;
    return new BigNumber(position.positionValue).dividedBy(size).toFixed();
}

function orderDirection(order: OpenOrder) {
    if (!order.reduceOnly) return order.side === 'B' ? 'long' : 'short';
    return order.side === 'A' ? 'close-long' : 'close-short';
}

function OrderDirectionLabel({ order }: { order: OpenOrder }) {
    const direction = orderDirection(order);
    if (direction === 'long') return <Trans>Long</Trans>;
    if (direction === 'short') return <Trans>Short</Trans>;
    if (direction === 'close-long') return <Trans>Close Long</Trans>;
    return <Trans>Close Short</Trans>;
}

function OrderTypeLabel({ orderType }: { orderType: string }) {
    switch (orderType) {
        case 'Market':
            return <Trans>Market</Trans>;
        case 'Limit':
            return <Trans>Limit</Trans>;
        case 'Stop Market':
            return <Trans>Stop Market</Trans>;
        case 'Stop Limit':
            return <Trans>Stop Limit</Trans>;
        case 'Take Profit Market':
            return <Trans>Take Profit Market</Trans>;
        case 'Take Profit Limit':
            return <Trans>Take Profit Limit</Trans>;
        default:
            return orderType;
    }
}

function TriggerConditionLabel({ condition }: { condition: string }) {
    const priceAbove = condition.match(/^Price above (.+)$/);
    if (priceAbove) return <Trans>Price above {priceAbove[1]}</Trans>;

    const priceBelow = condition.match(/^Price below (.+)$/);
    if (priceBelow) return <Trans>Price below {priceBelow[1]}</Trans>;

    return condition;
}

function PerpsIntentButton({
    intent,
    children,
    className,
}: {
    intent: PerpsIntent;
    children: React.ReactNode;
    className?: string;
}) {
    const navigate = useNavigate();
    const address = useCachedEvmAddress();
    const handleClick = async () => {
        try {
            if (address && isPerpsActionIntent(intent)) await capturePerpsActionClickAndWait(intent, address);
        } finally {
            await navigate({ to: `/perps/?${encodePerpsIntent(intent)}` });
        }
    };

    return (
        <button type="button" className={className} onClick={() => void handleClick()}>
            {children}
        </button>
    );
}

const PositionCard = memo(function PositionCard({
    position,
    orders,
    szDecimals,
    markPrice,
    onViewOrders,
}: {
    position: Position;
    orders: FrontendOpenOrdersResponse;
    szDecimals: number;
    markPrice?: string;
    onViewOrders: () => void;
}) {
    const isLong = new BigNumber(position.szi).gte(0);
    const pnl = new BigNumber(position.unrealizedPnl);
    const fundingPayment = getPerpsFundingPaymentPresentation(position.cumFunding.sinceOpen);
    const formattedFundingPayment = formatPerpsFundingPaymentUsd(position.cumFunding.sinceOpen);
    const formattedMargin = formatPerpsMarginUsd(position.marginUsed);
    const formattedPnl = formatPerpsPnlUsd(position.unrealizedPnl);
    const { tp, sl, hasAttachedTpslOrders } = selectPerpsPositionTpslOrders({ coin: position.coin, orders });
    const showAttachedOrders = hasAttachedTpslOrders && !tp && !sl;
    const coin = `${position.coin}-USDC`;
    const coinDisplayName = toPerpsCoinDisplayName(position.coin);
    const positionId = position.coin;
    const [sizeInUsd, setSizeInUsd] = useState(false);

    return (
        <article className="rounded-xl border border-line bg-primaryBottom p-3 text-main">
            <div className="flex h-9 flex-col justify-between">
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        className="flex items-center gap-1 text-sm font-semibold"
                        onClick={() => void openPerpsMarketOnWeb(coin)}
                    >
                        {coinDisplayName}
                        <CoinArrowIcon className="size-3" />
                    </button>
                    <span className="text-xs leading-[14px] text-second">
                        <Trans>PnL(USDC)</Trans>
                    </span>
                </div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                        <span
                            className={classNames(
                                'rounded-full px-1.5 py-0.5 text-xs font-medium leading-[14px]',
                                isLong ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger',
                            )}
                        >
                            {isLong ? <Trans>Buy</Trans> : <Trans>Sell</Trans>}
                        </span>
                        <span className="rounded-full bg-lightBg px-1.5 py-0.5 text-xs font-medium leading-[14px] text-third">
                            {position.leverage.type === 'isolated' ? <Trans>Isolated</Trans> : <Trans>Cross</Trans>}
                        </span>
                        <span className="rounded-full bg-lightBg px-1.5 py-0.5 text-xs font-medium leading-[14px] text-third">
                            {position.leverage.value}x
                        </span>
                    </div>
                    <strong
                        className={classNames(
                            'text-sm font-semibold leading-[14px]',
                            pnl.gte(0) ? 'text-success' : 'text-danger',
                        )}
                    >
                        <span aria-label={formattedPnl.exact} title={formattedPnl.exact}>
                            {formattedPnl.display}
                        </span>{' '}
                        ({formatPerpsReturnOnEquity(position.returnOnEquity)})
                    </strong>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3">
                <PositionMetric
                    label={
                        <button
                            type="button"
                            aria-label={sizeInUsd ? `Show size in ${coinDisplayName}` : 'Show size in USDC'}
                            className="flex items-center gap-0.5"
                            onClick={() => setSizeInUsd((value) => !value)}
                        >
                            <Trans>Size</Trans>({sizeInUsd ? 'USDC' : coinDisplayName})
                            <SwapIcon className="size-4" />
                        </button>
                    }
                    value={
                        sizeInUsd
                            ? formatPerpsUsd(position.positionValue)
                            : formatPerpsSize(new BigNumber(position.szi).abs(), szDecimals)
                    }
                />
                <PositionMetric
                    label={<Trans>Margin</Trans>}
                    value={
                        position.leverage.type === 'isolated' ? (
                            <PerpsIntentButton
                                className="flex items-center gap-1"
                                intent={{ kind: 'add-margin', coin, positionId }}
                            >
                                <span aria-label={formattedMargin.exact} title={formattedMargin.exact}>
                                    {formattedMargin.display}
                                </span>{' '}
                                <EditIcon className="size-4" />
                            </PerpsIntentButton>
                        ) : (
                            <span aria-label={formattedMargin.exact} title={formattedMargin.exact}>
                                {formattedMargin.display}
                            </span>
                        )
                    }
                />
                <PositionMetric
                    align="right"
                    label={<Trans>Funding</Trans>}
                    value={
                        <span
                            className={classNames(
                                { 'text-success': fundingPayment.direction === 'positive' },
                                { 'text-danger': fundingPayment.direction === 'negative' },
                            )}
                        >
                            <span aria-label={formattedFundingPayment.exact} title={formattedFundingPayment.exact}>
                                {formattedFundingPayment.display}
                            </span>
                        </span>
                    }
                />
                <PositionMetric
                    label={<Trans>Entry Price</Trans>}
                    value={formatPerpsPrice(position.entryPx, szDecimals)}
                />
                <PositionMetric
                    label={<Trans>Mark Price</Trans>}
                    value={formatPerpsPrice(positionMarkPrice(markPrice, position), szDecimals)}
                />
                <PositionMetric
                    align="right"
                    label={<Trans>Liq. Price</Trans>}
                    value={position.liquidationPx ? formatPerpsPrice(position.liquidationPx, szDecimals) : 'N/A'}
                />
            </div>

            <div className="mt-3 flex items-center gap-1 text-xs text-second">
                <Trans>TP/SL</Trans>
                {showAttachedOrders ? (
                    <button type="button" className="text-sm font-semibold text-highlight" onClick={onViewOrders}>
                        <Trans>View orders</Trans>
                    </button>
                ) : tp || sl ? (
                    <strong className="text-sm font-semibold text-main">
                        <span className="text-success">{tp ? formatPerpsPrice(tp.triggerPx, szDecimals) : '--'}</span>
                        {' / '}
                        <span className="text-danger">{sl ? formatPerpsPrice(sl.triggerPx, szDecimals) : '--'}</span>
                    </strong>
                ) : (
                    <strong className="text-sm font-semibold text-main">--/--</strong>
                )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3">
                <PerpsIntentButton
                    className="h-8 rounded-[22px] bg-lightBg text-xs font-medium"
                    intent={{ kind: 'edit-tpsl', coin, positionId }}
                >
                    <Trans>TP/SL</Trans>
                </PerpsIntentButton>
                <PerpsIntentButton
                    className="h-8 rounded-[22px] bg-lightBg text-xs font-medium"
                    intent={{ kind: 'limit-close', coin, positionId }}
                >
                    <Trans>Limit Close</Trans>
                </PerpsIntentButton>
                <PerpsIntentButton
                    className="h-8 rounded-[22px] bg-lightBg text-xs font-medium"
                    intent={{ kind: 'market-close', coin, positionId }}
                >
                    <Trans>Market Close</Trans>
                </PerpsIntentButton>
            </div>
        </article>
    );
});

function PositionMetric({
    label,
    value,
    align = 'left',
}: {
    label: React.ReactNode;
    value: React.ReactNode;
    align?: 'left' | 'right';
}) {
    return (
        <div className={classNames('min-w-0', { 'text-right': align === 'right' })}>
            <div className="text-xs leading-[14px] text-second">{label}</div>
            <div
                className={classNames('mt-0.5 text-sm font-semibold leading-5', {
                    'flex justify-end': align === 'right',
                })}
            >
                {value}
            </div>
        </div>
    );
}

const OpenOrderCard = memo(function OpenOrderCard({ order, szDecimals }: { order: OpenOrder; szDecimals: number }) {
    const direction = orderDirection(order);
    const isLong = direction === 'long' || direction === 'close-short';
    const isClosePosition = isClosePositionOpenOrder(order);
    const orderPrice = order.orderType.includes('Market') ? (
        <Trans>Market</Trans>
    ) : (
        formatPerpsPrice(order.limitPx, szDecimals)
    );
    const coin = `${order.coin}-USDC`;
    const coinDisplayName = toPerpsCoinDisplayName(order.coin);

    return (
        <article className="rounded-xl border border-line bg-primaryBottom p-3 text-main">
            <div className="flex gap-3">
                <TokenIcon
                    size={36}
                    disableBadge
                    symbol={coinDisplayName}
                    icon={resolvePerpsMarketIconUrl(order.coin)}
                    style={{
                        background: resolvePerpsMarketIconBackground(order.coin),
                        borderRadius: '50%',
                    }}
                    className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                        <button
                            type="button"
                            className="flex items-center gap-1 text-sm font-semibold"
                            onClick={() => void openPerpsMarketOnWeb(order.coin)}
                        >
                            {coinDisplayName}
                            <CoinArrowIcon className="size-3" />
                        </button>
                        <PerpsIntentButton
                            intent={{ kind: 'cancel-order', coin, orderId: String(order.oid) }}
                            className="flex size-6 items-center justify-center text-second"
                        >
                            <TrashIcon className="size-4" />
                            <span className="sr-only">
                                <Trans>Cancel order</Trans>
                            </span>
                        </PerpsIntentButton>
                    </div>
                    <div className="mt-0.5 flex items-center">
                        <span
                            className={classNames(
                                'rounded-full px-1.5 py-0.5 text-xs font-medium leading-[14px]',
                                isLong ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger',
                            )}
                        >
                            <OrderTypeLabel orderType={order.orderType} /> / <OrderDirectionLabel order={order} />
                        </span>
                    </div>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
                <PositionMetric
                    label={<Trans>Size</Trans>}
                    value={isClosePosition ? <Trans>Close position</Trans> : formatPerpsSize(order.sz, szDecimals)}
                />
                <PositionMetric
                    label={<Trans>Original Size</Trans>}
                    value={isClosePosition ? '--' : formatPerpsSize(order.origSz, szDecimals)}
                />
                <PositionMetric align="right" label={<Trans>Order price</Trans>} value={orderPrice} />
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
                <div className="min-w-0">
                    {order.isTrigger ? (
                        <>
                            <div className="text-xs leading-[14px] text-second">
                                <Trans>Trigger Condition</Trans>
                            </div>
                            <strong className="block truncate text-sm font-semibold leading-5">
                                <TriggerConditionLabel condition={order.triggerCondition} />
                            </strong>
                        </>
                    ) : (
                        <div className="flex items-center gap-1 text-xs text-second">
                            <Trans>TP/SL</Trans>
                            <strong className="text-sm font-semibold text-main">--/--</strong>
                        </div>
                    )}
                </div>
                <time className="shrink-0 text-xs leading-[14px] text-second">
                    {new Date(order.timestamp).toLocaleString()}
                </time>
            </div>
        </article>
    );
});

export const PerpsAccountPage = memo(function PerpsAccountPage({
    intent,
    openId,
    accountOpenTracked,
}: {
    intent?: ActionIntent;
    openId?: string;
    accountOpenTracked?: boolean;
}) {
    const navigate = useNavigate();
    const address = useCachedEvmAddress();
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const assetContexts = usePerpsAccountSubscriptions(address as PerpsAddress | undefined);
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const szDecimalsByCoin = useMemo(
        () =>
            new Map(
                (markets.data ?? []).flatMap((metadata) =>
                    metadata.universe.map((coin) => [coin.name, coin.szDecimals] as const),
                ),
            ),
        [markets.data],
    );
    const markPriceByCoin = useMemo(() => {
        const marketMetadata = markets.data;
        if (!marketMetadata) return new Map<string, string>();
        return new Map(
            marketMetadata.flatMap((metadata) =>
                metadata.universe.flatMap(({ name }) => {
                    const staticPart = resolveCoinStatic(marketMetadata, name);
                    if (!staticPart) return [];
                    const markPrice = pickRawAssetCtxForCoin(
                        assetContexts,
                        staticPart.dex,
                        staticPart.coinIndexInUniverse,
                    )?.markPx;
                    return markPrice ? [[name, markPrice] as const] : [];
                }),
            ),
        );
    }, [assetContexts, markets.data]);
    const queryAddress = (address ?? '0x0000000000000000000000000000000000000000') as PerpsAddress;
    const computedAccount = usePerpsComputedAccountValue(address as PerpsAddress | undefined);
    const abstraction = useQuery({
        ...perpsUserAbstractionQueryOptions(client, queryAddress),
        enabled: Boolean(address),
        staleTime: Number.POSITIVE_INFINITY,
    });
    const spotAccount = useQuery({
        ...perpsSpotAccountQueryOptions(client, queryAddress),
        enabled: Boolean(address),
        staleTime: Number.POSITIVE_INFINITY,
    });
    const [tab, setTab] = useState<PerpsAccountTab>(() => getPerpsAccountTab(intent));
    const handleOpenWithdraw = useCallback(async () => {
        try {
            if (address) {
                await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS, {
                    firefly_wallet_address: address,
                });
            }
        } finally {
            await navigate({ to: '/perps/withdraw' });
        }
    }, [address, navigate]);
    const handleOpenDeposit = useCallback(async () => {
        try {
            if (address) {
                await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_ADD_FUNDS_OPEN_SUCCESS, {
                    firefly_wallet_address: address,
                });
            }
        } finally {
            await navigate({ to: '/perps/deposit' });
        }
    }, [address, navigate]);
    const accountQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, queryAddress, dex),
            enabled: Boolean(address),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });
    const orderQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsOpenOrdersQueryOptions(client, queryAddress, dex),
            enabled: Boolean(address),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });
    const fills = useQuery({
        queryKey: perpsAggregatedFillsQueryKey(queryAddress),
        queryFn: ({ signal }) => client.info.userFills({ user: queryAddress, aggregateByTime: true }, signal),
        enabled: Boolean(address),
        staleTime: Number.POSITIVE_INFINITY,
    });
    const data = accountQueries[0]?.data;
    const positions = useMemo(
        () =>
            sortPerpsPositionsNewestFirst(
                accountQueries.flatMap((query) => query.data?.assetPositions ?? []),
                fills.data ?? [],
            ),
        [accountQueries, fills.data],
    );
    const openOrders = useMemo(
        () => sortPerpsOrdersNewestFirst(orderQueries.flatMap((query) => query.data ?? [])),
        [orderQueries],
    );
    const isAccountLoading = markets.isPending || accountQueries.some((query) => query.isPending);
    const isOrdersLoading = markets.isPending || orderQueries.some((query) => query.isPending);
    const unifiedRisk = useMemo(
        () =>
            computeUnifiedAccountRisk(
                accountQueries.flatMap((query, index) => {
                    const collateralToken = markets.data?.[index]?.collateralToken;
                    if (collateralToken === undefined || !query.data) return [];
                    return [
                        {
                            collateralToken,
                            crossMaintenanceMarginUsed: query.data.crossMaintenanceMarginUsed,
                            positions: query.data.assetPositions.map(({ position }) => position),
                        },
                    ];
                }),
                spotAccount.data?.balances ?? [],
            ),
        [accountQueries, markets.data, spotAccount.data?.balances],
    );
    const isUnifiedAccount = abstraction.data === 'unifiedAccount';
    const unrealizedPnl = useMemo(
        () => positions.reduce((total, item) => total.plus(item.position.unrealizedPnl), new BigNumber(0)),
        [positions],
    );
    const maintenanceMargin = isUnifiedAccount ? unifiedRisk.maintenanceMargin : data?.crossMaintenanceMarginUsed;
    const crossRatio = isUnifiedAccount
        ? new BigNumber(unifiedRisk.ratio)
        : new BigNumber(data?.crossMarginSummary.totalMarginUsed || 0).dividedBy(
              data?.crossMarginSummary.accountValue || 1,
          );
    const balance = accountValueParts(computedAccount.accountValue ?? data?.marginSummary.accountValue);
    const withdrawable = computedAccount.withdrawable ?? data?.withdrawable;
    const isBalanceLoading = isAccountLoading || computedAccount.isQueryPending;
    const visiblePositions = fills.isLoading ? [] : positions;
    const hasBatchAction = tab === 'positions' ? Boolean(visiblePositions.length) : openOrders.length > 0;

    useEffect(() => {
        if (intent || accountOpenTracked) return;
        capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_ACCOUNT_OPEN_SUCCESS, {});
    }, [accountOpenTracked, intent, openId]);

    useEffect(() => {
        if (!address || intent) return;
        capturePerpsWalletEvent(
            tab === 'positions'
                ? WalletTelemetryEventId.PERPS_POSITIONS_LIST_OPEN_SUCCESS
                : WalletTelemetryEventId.PERPS_ORDERS_LIST_OPEN_SUCCESS,
            { firefly_wallet_address: address },
        );
    }, [address, intent, openId, tab]);

    useEffect(() => {
        if (intent) setTab(getPerpsAccountTab(intent));
    }, [intent]);

    return (
        <div className="no-scrollbar flex min-h-0 w-full flex-1 flex-col overflow-y-auto overflow-x-hidden bg-primaryBottom text-main">
            <NavigationBar
                className="shrink-0"
                backIcon={<BackIcon className="size-6" />}
                onBack={() => navigate({ to: '/', replace: true })}
            >
                <h1 className="text-lg font-semibold">
                    <Trans>Perpetuals</Trans>
                </h1>
            </NavigationBar>

            <main className="flex shrink-0 flex-col px-4 pb-6">
                <section className="py-4">
                    <div className="flex items-end gap-1 leading-none">
                        <span className="text-5xl font-normal leading-[56px] text-third">$</span>
                        <strong className="text-5xl font-bold leading-[56px]">
                            {isBalanceLoading || !balance ? '--' : balance.integer}
                            {!isBalanceLoading && balance ? (
                                <span className="text-2xl font-semibold leading-8">.{balance.decimal}</span>
                            ) : null}
                        </strong>
                    </div>
                    <dl className="space-y-1 text-[13px] leading-[17px] text-second">
                        <div className="flex gap-1">
                            <dt>
                                <Trans>Unrealized PnL:</Trans>
                            </dt>
                            <dd
                                className={classNames(
                                    'font-bold',
                                    unrealizedPnl.gte(0) ? 'text-success' : 'text-danger',
                                )}
                            >
                                {formatPerpsPnl(unrealizedPnl)}
                            </dd>
                        </div>
                        <div className="flex gap-1">
                            <dt>
                                <Trans>Withdrawable Value:</Trans>
                            </dt>
                            <dd>{isBalanceLoading ? '--' : formatPerpsBalance(withdrawable)}</dd>
                        </div>
                        <div className="flex gap-1">
                            <dt>
                                <Trans>Maintenance Margin:</Trans>
                            </dt>
                            <dd>{formatPerpsUsd(maintenanceMargin)}</dd>
                        </div>
                        <div className="flex gap-1">
                            <dt>
                                {isUnifiedAccount ? (
                                    <Trans>Unified Account Ratio:</Trans>
                                ) : (
                                    <Trans>Cross Margin Ratio:</Trans>
                                )}
                            </dt>
                            <dd
                                className={classNames(
                                    crossRatio.isFinite() && crossRatio.lt(0.8) ? 'text-success' : 'text-danger',
                                )}
                            >
                                {crossRatio.isFinite() ? formatPerpsPercent(crossRatio.multipliedBy(100)) : '--'}
                            </dd>
                        </div>
                    </dl>

                    <div className="mt-6 grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            className="flex h-10 items-center justify-center gap-1.5 rounded-[20px] bg-lightBg text-sm font-medium"
                            onClick={() => void handleOpenWithdraw()}
                        >
                            <WithdrawIcon className="size-5" /> <Trans>Withdraw</Trans>
                        </button>
                        <button
                            type="button"
                            className="flex h-10 items-center justify-center gap-1.5 rounded-[20px] bg-lightBg text-sm font-medium"
                            onClick={() => void handleOpenDeposit()}
                        >
                            <DepositIcon className="size-5" /> <Trans>Add Funds</Trans>
                        </button>
                    </div>
                </section>

                <section>
                    <div className="flex h-9 items-start justify-between">
                        <div role="tablist" aria-label={t`Perpetuals account`} className="flex h-9 items-start gap-3">
                            <button
                                type="button"
                                role="tab"
                                aria-selected={tab === 'positions'}
                                className="h-9 border-b-[2.5px] border-transparent text-base font-semibold text-second aria-selected:border-main aria-selected:text-main"
                                onClick={() => setTab('positions')}
                            >
                                <Trans>Positions</Trans>
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={tab === 'orders'}
                                className="h-9 border-b-[2.5px] border-transparent text-base font-semibold text-second aria-selected:border-main aria-selected:text-main"
                                onClick={() => setTab('orders')}
                            >
                                <Trans>Open Orders</Trans>
                            </button>
                        </div>
                        <button
                            type="button"
                            aria-label={t`Trading history`}
                            className="flex size-7 items-center justify-center"
                            onClick={() => navigate({ to: '/perps/history' })}
                        >
                            <HistoryIcon className="size-6" />
                        </button>
                    </div>

                    {hasBatchAction ? (
                        <div className="mt-4 flex justify-end">
                            <PerpsIntentButton
                                intent={{ kind: tab === 'positions' ? 'close-all' : 'cancel-all' }}
                                className="flex h-[34px] items-center justify-center gap-1 rounded-2xl border border-secondaryLine px-4 text-sm font-medium"
                            >
                                <BatchActionIcon className="size-3.5" />
                                {tab === 'positions' ? <Trans>Close all</Trans> : <Trans>Cancel all</Trans>}
                            </PerpsIntentButton>
                        </div>
                    ) : null}

                    <div className="mt-4 space-y-3">
                        {tab === 'positions'
                            ? visiblePositions.map(({ position }) => {
                                  const szDecimals = szDecimalsByCoin.get(position.coin);
                                  return szDecimals === undefined ? null : (
                                      <PositionCard
                                          key={position.coin}
                                          position={position}
                                          orders={openOrders}
                                          szDecimals={szDecimals}
                                          markPrice={markPriceByCoin.get(position.coin)}
                                          onViewOrders={() => setTab('orders')}
                                      />
                                  );
                              })
                            : openOrders.map((order) => {
                                  const szDecimals = szDecimalsByCoin.get(order.coin);
                                  return szDecimals === undefined ? null : (
                                      <OpenOrderCard key={order.oid} order={order} szDecimals={szDecimals} />
                                  );
                              })}

                        {tab === 'positions' && !isAccountLoading && !fills.isLoading && !positions.length ? (
                            <p className="py-10 text-center text-sm text-second">
                                <Trans>No open positions</Trans>
                            </p>
                        ) : null}
                        {tab === 'orders' && !isOrdersLoading && !openOrders.length ? (
                            <p className="py-10 text-center text-sm text-second">
                                <Trans>No open orders</Trans>
                            </p>
                        ) : null}
                    </div>
                </section>
            </main>
            {intent ? (
                <PerpsActionSheet
                    intent={intent}
                    positions={positions.map(({ position }) => position)}
                    orders={openOrders}
                    isAccountLoading={isAccountLoading}
                    isOrdersLoading={isOrdersLoading}
                    withdrawable={withdrawable}
                    onClose={() => navigate({ to: '/perps', replace: true })}
                />
            ) : null}
        </div>
    );
});
