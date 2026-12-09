import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { HistoryIcon } from '@dimensiondev/icons/HistoryIcon';
import { LeaderboardIcon } from '@dimensiondev/icons/LeaderboardIcon';
import {
    encodePerpsIntent,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type PerpsIntent,
} from '@dimensiondev/iframe-bridge';
import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { sortPerpsOrdersNewestFirst, sortPerpsPositionsNewestFirst } from '@dimensiondev/perps/perpsAccountOrdering';
import { perpsAggregatedFillsQueryKey } from '@dimensiondev/perps/perpsAccountSubscriptions';
import { pickRawAssetCtxForCoin, resolveCoinStatic } from '@dimensiondev/perps-core';
import {
    formatPerpsBalance,
    formatPerpsPercent,
    formatPerpsPrice,
    formatPerpsSize,
    formatPerpsUsd,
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
import { IconButton } from '@dimensiondev/ui/IconButton';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { cn } from '@dimensiondev/utils/cn';
import { formatPercentRate } from '@dimensiondev/utils/formatPercentRate';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import BigNumber from 'bignumber.js';
import { memo, useEffect, useMemo, useState } from 'react';

import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { PortfolioCard } from '#/components/FireflyWallet/PortfolioCard.js';
import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';
import { TransferExploreButtons } from '#/components/FireflyWallet/TransferExploreButtons.js';
import { NavigationBar, NavigationBarRight } from '#/components/NavigationBar.js';
import { computeUnifiedAccountRisk } from '#/components/Perps/computeUnifiedAccountRisk.js';
import { isClosePositionOpenOrder } from '#/components/Perps/openOrderPresentation.js';
import { openPerpsMarketOnWeb, toPerpsMarketPath } from '#/components/Perps/openPerpsMarketOnWeb.js';
import { getPerpsAccountTab, type PerpsAccountTab } from '#/components/Perps/perpsAccountTab.js';
import { PerpsActionSheet } from '#/components/Perps/PerpsActionSheet.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/perpsCoin.js';
import { PerpsIntentButton } from '#/components/Perps/PerpsIntentButton.js';
import { PositionCard, PositionMetric } from '#/components/Perps/PositionCard.js';
import { usePerpsAccountSubscriptions } from '#/components/Perps/usePerpsAccountSubscriptions.js';
import { UNDERLINE_TAB_ITEM_CLASS_NAME, UNDERLINE_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { capturePerpsWalletEvent } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useCachedEvmAddress } from '#/hooks/useCachedWalletAddresses.js';
import { getWalletPortfolioSummaryQueryOptions } from '#/queries/firefly/getWalletPortfolioSummaryQueryOptions.js';

type ActionIntent = Exclude<PerpsIntent, { kind: 'account' | 'deposit' | 'withdraw' | 'place-order' }>;
type OpenOrder = FrontendOpenOrdersResponse[number];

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
        <article className="rounded-2xl bg-primaryBottom p-3 text-main">
            <div className="flex gap-3">
                <PerpsCoinIcon coin={order.coin} name={coinDisplayName} size={36} />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                        <button
                            type="button"
                            className="flex items-center gap-1 text-sm font-semibold"
                            onClick={() => void openPerpsMarketOnWeb(order.coin)}
                        >
                            {coinDisplayName}
                            <ChevronRightIcon className="size-3" />
                        </button>
                        <PerpsIntentButton
                            intent={{ kind: 'cancel-order', coin, orderId: String(order.oid) }}
                            className="flex size-6 items-center justify-center text-second"
                        >
                            <DeleteIcon className="size-4" />
                            <span className="sr-only">
                                <Trans>Cancel order</Trans>
                            </span>
                        </PerpsIntentButton>
                    </div>
                    <div className="mt-0.5 flex items-center">
                        <span
                            className={cn(
                                'rounded-full px-1.5 py-0.5 text-xs font-medium leading-4',
                                isLong
                                    ? 'bg-ui-v2-text-success/10 text-ui-v2-text-success'
                                    : 'bg-ui-v2-text-danger/10 text-ui-v2-text-danger',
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
    const maintenanceMargin = isUnifiedAccount ? unifiedRisk.maintenanceMargin : data?.crossMaintenanceMarginUsed;
    const crossRatio = isUnifiedAccount
        ? new BigNumber(unifiedRisk.ratio)
        : new BigNumber(data?.crossMarginSummary.totalMarginUsed || 0).dividedBy(
              data?.crossMarginSummary.accountValue || 1,
          );
    const { data: perpsAccount } = useQuery(getWalletPortfolioSummaryQueryOptions(address ?? undefined, 'perps'));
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
        <div className="ui-v2 no-scrollbar flex min-h-0 w-full flex-1 flex-col overflow-y-auto overflow-x-hidden bg-ui-v2-surface-background text-main">
            <NavigationBar
                className="sticky top-0 z-10 shrink-0 bg-ui-v2-surface-background"
                backIcon={<ChevronLeftIcon className="size-6" />}
                onBack={() => navigate({ to: '/', replace: true })}
            >
                <h1 className="text-lg font-semibold">
                    <Trans>Perpetuals</Trans>
                </h1>
                <NavigationBarRight className="gap-2">
                    <IconButton
                        icon={LeaderboardIcon}
                        label={t`Leaderboard`}
                        size="lg"
                        onClick={() => {
                            iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                                path: '/perps/leaderboard',
                            });
                        }}
                    />
                </NavigationBarRight>
            </NavigationBar>

            <main className="flex shrink-0 flex-col px-4 pb-6">
                <section className="py-2">
                    <PortfolioCard
                        value={computedAccount.accountValue ?? data?.marginSummary.accountValue ?? '0'}
                        isLoading={isBalanceLoading}
                        address={address ?? undefined}
                        accountType="perps"
                        label={
                            address ? (
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-0.5 text-sm font-medium leading-5 text-second transition-colors hover:text-main"
                                    onClick={() => {
                                        iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                                            path: `/perps/profile/${address}`,
                                        });
                                    }}
                                >
                                    <Trans>Portfolio</Trans>
                                    <ChevronRightIcon className="size-4" />
                                </button>
                            ) : undefined
                        }
                        labelExtra={
                            <div className="flex items-center gap-1 whitespace-nowrap text-sm leading-5">
                                <span className="font-medium text-ui-v2-text-tertiary">
                                    <Trans>Available:</Trans>
                                </span>
                                <MaskedValue className="font-mono font-semibold text-ui-v2-text-primary">
                                    {isBalanceLoading ? '--' : formatPerpsBalance(withdrawable)}
                                </MaskedValue>
                            </div>
                        }
                        actions={<TransferExploreButtons account="perps" explorePath={toPerpsMarketPath('BTC-USDC')} />}
                        className="mx-0 mt-0"
                    >
                        {perpsAccount ? (
                            <MaskedValue
                                className={cn(
                                    'mt-1 w-full whitespace-nowrap font-mono text-sm font-medium leading-5',
                                    Number(perpsAccount.pnl_24h) >= 0
                                        ? 'text-ui-v2-text-success'
                                        : 'text-ui-v2-text-accent',
                                )}
                            >
                                {formatPnlUSD(perpsAccount.pnl_24h)}(
                                {formatPercentRate(Number(perpsAccount.pnl_24h_percent) / 100)})
                            </MaskedValue>
                        ) : null}
                        <dl className="mt-3 grid w-full grid-cols-2 gap-2">
                            <div className="rounded-lg bg-ui-v2-surface-background px-2 py-1.5">
                                <dt className="text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                                    <Trans>Maint. Margin</Trans>
                                </dt>
                                <dd className="mt-1 font-mono text-sm font-semibold leading-5 text-ui-v2-text-primary">
                                    {formatPerpsUsd(maintenanceMargin)}
                                </dd>
                            </div>
                            <div className="rounded-lg bg-ui-v2-surface-background px-2 py-1.5">
                                <dt className="text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                                    {isUnifiedAccount ? (
                                        <Trans>Unified Account Ratio</Trans>
                                    ) : (
                                        <Trans>Margin Ratio</Trans>
                                    )}
                                </dt>
                                <dd
                                    className={cn(
                                        'mt-1 font-mono text-sm font-semibold leading-5',
                                        crossRatio.isFinite() && crossRatio.lt(0.8)
                                            ? 'text-ui-v2-text-success'
                                            : 'text-ui-v2-text-danger',
                                    )}
                                >
                                    {crossRatio.isFinite() ? formatPerpsPercent(crossRatio.multipliedBy(100)) : '--'}
                                </dd>
                            </div>
                        </dl>
                    </PortfolioCard>
                </section>

                <section>
                    <div className="sticky top-11 z-10 -mx-4 border-b border-ui-v2-border-subtle bg-ui-v2-surface-background px-4">
                        <TabBar
                            value={tab}
                            onValueChange={(value) => setTab(value as PerpsAccountTab)}
                            className="w-full"
                        >
                            <TabBarList
                                aria-label={t`Perpetuals account`}
                                className={cn(UNDERLINE_TAB_LIST_CLASS_NAME, 'w-full')}
                            >
                                <TabBarItem value="positions" className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                                    <Trans>Positions</Trans>
                                </TabBarItem>
                                <TabBarItem value="orders" className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                                    <Trans>Open Orders</Trans>
                                </TabBarItem>
                                <IconButton
                                    icon={HistoryIcon}
                                    label={t`Trading history`}
                                    size="lg"
                                    className="!ml-auto text-second"
                                    onClick={() => navigate({ to: '/perps/history' })}
                                />
                            </TabBarList>
                        </TabBar>
                    </div>

                    {hasBatchAction ? (
                        <div className="mt-4">
                            <PerpsIntentButton
                                intent={{ kind: tab === 'positions' ? 'close-all' : 'cancel-all' }}
                                className="flex h-9 items-center justify-center gap-1.5 rounded-full bg-ui-v2-surface-base px-3 text-medium font-medium text-ui-v2-text-secondary"
                            >
                                {tab === 'positions' ? <Trans>Close all</Trans> : <Trans>Cancel all</Trans>}
                                <CloseIcon className="size-3.5" />
                            </PerpsIntentButton>
                        </div>
                    ) : null}

                    <div className="mt-4 space-y-4">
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
                            <TabEmptyState message={<Trans>No open positions</Trans>} />
                        ) : null}
                        {tab === 'orders' && !isOrdersLoading && !openOrders.length ? (
                            <TabEmptyState message={<Trans>No open orders</Trans>} />
                        ) : null}
                    </div>
                </section>
            </main>
            {intent ? (
                // Remount per open: the sheet seeds its inputs (e.g. a TP/SL price dragged on the chart)
                // from the intent on mount, and a second open would otherwise keep the first values.
                <PerpsActionSheet
                    key={openId ?? encodePerpsIntent(intent)}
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
