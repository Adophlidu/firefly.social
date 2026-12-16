'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import type { PerpsIntent, PerpsModifyOrderIntent, PerpsOrderEditField } from '@dimensiondev/iframe-bridge';
import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { sortPerpsOrdersNewestFirst, sortPerpsPositionsNewestFirst } from '@dimensiondev/perps/perpsAccountOrdering';
import { perpsAggregatedFillsQueryKey } from '@dimensiondev/perps/perpsAccountSubscriptions';
import { selectPerpsPositionTpslOrders } from '@dimensiondev/perps/selectPerpsPositionTpslOrders';
import type { PerpsUserFill } from '@dimensiondev/perps-core';
import {
    formatPerpsFundingPayment,
    formatPerpsPercent,
    formatPerpsPnl,
    formatPerpsPrice,
    formatPerpsReturnOnEquity,
    formatPerpsSize,
    formatPerpsUsd,
} from '@dimensiondev/perps-core/utils';
import {
    type PerpsAccountData,
    perpsAccountQueryOptions,
    type PerpsAddress,
    type PerpsOpenOrdersData,
    perpsOpenOrdersQueryOptions,
    usePerpsClient,
    usePerpsMarkets,
} from '@dimensiondev/perps-react';
import { Badge } from '@dimensiondev/ui/Badge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { getUnderlineTabClassName } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueries, useQuery } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { toDisplayPerpsMarketName, toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import {
    canonicalizeOpenOrderEditValue,
    isOpenOrderEditChanged,
    isValidOpenOrderEdit,
    normalizeOpenOrderEditInput,
} from '#/components/Perps/openOrderEdit.js';
import { getOpenOrderPresentation, getOpenOrderTpslChildren } from '#/components/Perps/openOrderPresentation.js';
import type { PerpsAccountTab } from '#/components/Perps/perpsAccountTab.js';
import {
    formatPerpsFundingPaymentUsd,
    formatPerpsMarginUsd,
    formatPerpsPnlUsd,
} from '#/components/Perps/perpsNumberPresentation.js';
import { FillDirectionLabel, OrderDirectionLabel, OrderTypeLabel } from '#/components/Perps/PerpsOrderLabels.js';
import { getPerpsLiquidationDistance } from '#/components/Perps/perpsPositionRisk.js';
import { PerpsPositionsEmptyState } from '#/components/Perps/PerpsPositionsEmptyState.js';
import { PerpsPositionShareButton } from '#/components/Perps/PerpsPositionShareButton.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { PerpsShowMoreButton } from '#/components/Perps/PerpsShowMoreButton.js';
import { PerpsTpslDetailsModal } from '#/components/Perps/PerpsTpslDetailsModal.js';
import { PerpsWeeklyRecapButton } from '#/components/Perps/PerpsWeeklyRecapButton.js';
import { buildTradingHistoryFinancials } from '#/components/Perps/tradingHistoryPresentation.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

interface Props {
    address?: PerpsAddress;
    markPriceByCoin: ReadonlyMap<string, string>;
    tab: PerpsAccountTab;
    onTabChange: (tab: PerpsAccountTab) => void;
    onIntent: (intent: PerpsIntent) => void;
    onModifyOrder: (intent: PerpsModifyOrderIntent) => Promise<void>;
    onSelectMarket: (coin: string) => void;
}

interface OrderEditState {
    orderId: number;
    field: PerpsOrderEditField;
    value: string;
}

const webkitScrollbarClassName =
    '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-third [&::-webkit-scrollbar-track]:bg-lightBg [&::-webkit-scrollbar]:size-2';
const visibleScrollbarClassName = cn(
    '[scrollbar-color:var(--color-third)_var(--color-light-bg)] [scrollbar-width:thin]',
    webkitScrollbarClassName,
);

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
});

function formatDateTime(timestamp: number) {
    return dateTimeFormatter.format(timestamp);
}

/**
 * `settled` marks a list that is really empty (not loading, not failed): on the desktop terminal
 * the account panel then shrinks to its minimum and gives the height to the chart
 * (`.accountPanelSlot` in the stylesheet).
 */
function EmptyState({
    children,
    settled = false,
    description,
    action,
}: {
    children: React.ReactNode;
    settled?: boolean;
    description?: React.ReactNode;
    action?: React.ReactNode;
}) {
    return (
        <NoResultsFallback
            size="sm"
            fill
            description={description}
            action={action}
            data-perps-account-empty={settled ? '' : undefined}
            className="min-h-[72px] flex-1 max-lg:flex-none max-lg:py-8"
            message={children}
        />
    );
}

function TriggerConditionLabel({ condition }: { condition: string }) {
    const priceAbove = condition.match(/^Price above (.+)$/);
    if (priceAbove) return <Trans>Price above {priceAbove[1]}</Trans>;

    const priceBelow = condition.match(/^Price below (.+)$/);
    if (priceBelow) return <Trans>Price below {priceBelow[1]}</Trans>;

    return condition;
}

function getPositionMarkPrice(liveMarkPrice: string | undefined, positionValue: string, size: string) {
    const markPrice = new BigNumber(liveMarkPrice ?? '');
    if (markPrice.isFinite() && markPrice.gt(0)) return markPrice.toFixed();
    const absoluteSize = new BigNumber(size).abs();
    return absoluteSize.gt(0) ? new BigNumber(positionValue).dividedBy(absoluteSize).toFixed() : undefined;
}

/** The liquidation price, with how far the mark is from it; warn/danger tones at 10% / 5%. */
function LiquidationPrice({
    liquidationPrice,
    markPrice,
    isLong,
    szDecimals,
}: {
    liquidationPrice: string | null;
    markPrice: string | undefined;
    isLong: boolean;
    szDecimals: number | undefined;
}) {
    if (!liquidationPrice || szDecimals === undefined) return 'N/A';
    const distance = getPerpsLiquidationDistance({ markPrice, liquidationPrice, isLong });
    const percent = distance
        ? formatPerpsPercent(distance.ratio * 100, { decimalPlaces: 1, minimumDecimalPlaces: 1 })
        : null;
    return (
        <>
            <span className="block whitespace-nowrap">{formatPerpsPrice(liquidationPrice, szDecimals)}</span>
            {distance && percent ? (
                <Badge tone={distance.tone} className="mt-1" title={t`Distance from the mark price to liquidation`}>
                    <Trans>{percent} away</Trans>
                </Badge>
            ) : null}
        </>
    );
}

function formatSignedPercent(value: BigNumber) {
    const formatted = formatPerpsPercent(value, { signed: true });
    return formatted === '--' ? formatted : `(${formatted})`;
}

function formatPositionReturnOnEquity(value: string) {
    const formatted = formatPerpsReturnOnEquity(value);
    return formatted === '--' ? formatted : `(${formatted})`;
}

interface TabsProps {
    tab: PerpsAccountTab;
    counts: Record<'positions' | 'orders', number>;
    onChange: (tab: PerpsAccountTab) => void;
    /** The account's figures, at the end of the tab row on desktop. */
    summary?: React.ReactNode;
}

function SummaryFigure({ label, value, className }: { label: React.ReactNode; value: string; className?: string }) {
    return (
        <span className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-second">{label}</span>
            <span className={cn('font-semibold tabular-nums', className ?? 'text-main')}>{value}</span>
        </span>
    );
}

/** Margin in use and open PnL; the account value and cash are in the page header. */
function AccountSummary({ positions }: { positions: PerpsAccountData['assetPositions'] }) {
    const margin = positions.reduce((sum, { position }) => sum.plus(position.marginUsed), new BigNumber(0));
    const pnl = positions.reduce((sum, { position }) => sum.plus(position.unrealizedPnl), new BigNumber(0));
    const pnlText = `${pnl.isNegative() ? '-' : pnl.isZero() ? '' : '+'}${formatPerpsUsd(pnl.abs().toFixed())}`;
    return (
        <div className={styles.accountSummary}>
            <SummaryFigure label={<Trans>Margin Used</Trans>} value={formatPerpsUsd(margin.toFixed())} />
            <SummaryFigure
                label={<Trans>Unrealized PnL</Trans>}
                value={pnlText}
                className={pnl.isZero() ? undefined : pnl.isNegative() ? 'text-fail' : 'text-success'}
            />
        </div>
    );
}

/**
 * On a phone the tabs sit at the foot of the first screen and their content below it, so tapping one
 * brings the panel up. The terminal shows the panel already, and scrolling would move its fixed layout.
 */
function scrollToAccountPanel(event: React.MouseEvent<HTMLElement>) {
    if (window.matchMedia('(min-width: 1280px)').matches) return;
    const tab = event.currentTarget;
    // The tab bar answers a second tap by scrolling the page to its top, away from the list.
    if (tab.dataset.state === 'active') event.preventDefault();
    tab.closest('section')?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
}

function AccountTabs({ tab, counts, onChange, summary }: TabsProps) {
    const tabs = [
        { id: 'positions' as const, label: <Trans>Positions</Trans> },
        { id: 'orders' as const, label: <Trans>Open Orders</Trans> },
        { id: 'history' as const, label: <Trans>Trading History</Trans> },
    ];
    // On a phone the tabs scroll sideways; a tab selected from a link or by an order must not start out of view.
    // Only the list is scrolled: scrollIntoView would also pull the page down to the panel on load.
    const containerRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const active = containerRef.current?.querySelector<HTMLElement>('[data-state="active"]');
        const list = active?.parentElement;
        if (!active || !list) return;
        const offset = active.getBoundingClientRect().left - list.getBoundingClientRect().left;
        list.scrollLeft += offset - (list.clientWidth - active.offsetWidth) / 2;
    }, [tab]);
    return (
        <div ref={containerRef} className="contents">
            <TabBar
                value={tab}
                onValueChange={(value) => onChange(value as PerpsAccountTab)}
                className={cn(styles.accountTabBar, 'flex items-start')}
            >
                <TabBarList
                    aria-label={t`Perpetuals account`}
                    className={cn(styles.accountTabs, 'min-w-0 flex-1 items-start border-b border-line')}
                >
                    {tabs.map((item) => (
                        <TabBarItem
                            key={item.id}
                            value={item.id}
                            onClick={scrollToAccountPanel}
                            className={cn(
                                getUnderlineTabClassName({ active: 'data-state', branded: false, size: 'md' }),
                                styles.accountTab,
                                'outline-none focus-visible:ring-2 focus-visible:ring-highlight',
                            )}
                        >
                            {item.label}
                            {item.id === 'positions' || item.id === 'orders' ? `(${counts[item.id]})` : ''}
                        </TabBarItem>
                    ))}
                </TabBarList>
                {summary}
            </TabBar>
        </div>
    );
}

function InlineOrderEdit({
    label,
    field,
    szDecimals,
    value,
    isValid,
    canConfirm,
    isPending,
    onChange,
    onConfirm,
    onCancel,
}: {
    label: string;
    field: PerpsOrderEditField;
    szDecimals: number;
    value: string;
    isValid: boolean;
    canConfirm: boolean;
    isPending: boolean;
    onChange(value: string): void;
    onConfirm(): void;
    onCancel(): void;
}) {
    return (
        <div
            className="flex w-full min-w-0 max-w-[140px] items-center gap-1"
            onBlur={(event) => {
                if (!isPending && !event.currentTarget.contains(event.relatedTarget)) onCancel();
            }}
        >
            <input
                autoFocus
                aria-label={label}
                aria-invalid={!isValid}
                disabled={isPending}
                value={value}
                inputMode="decimal"
                className="aria-invalid:border-danger h-8 min-w-0 flex-1 rounded-md border border-second bg-transparent px-2 text-main outline-none focus:border-highlight"
                onChange={(event) => {
                    const normalized = normalizeOpenOrderEditInput(event.target.value, field, szDecimals);
                    if (normalized !== null) onChange(normalized);
                }}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && canConfirm) onConfirm();
                    if (event.key === 'Escape' && !isPending) onCancel();
                }}
            />
            <button
                type="button"
                disabled={!canConfirm}
                className="shrink-0 font-semibold text-highlight disabled:opacity-40"
                onClick={onConfirm}
            >
                {isPending ? <Trans>Updating…</Trans> : <Trans>Confirm</Trans>}
            </button>
        </div>
    );
}

function MobileField({
    label,
    value,
    valueClassName,
}: {
    label: React.ReactNode;
    value: React.ReactNode;
    valueClassName?: string;
}) {
    return (
        <div className="min-w-0">
            <span className="block text-xs leading-4 text-third">{label}</span>
            <span className={cn('mt-1 block min-w-0 break-words text-sm font-medium leading-5', valueClassName)}>
                {value}
            </span>
        </div>
    );
}

function MarginModeLabel({ type }: { type: 'cross' | 'isolated' }) {
    return type === 'isolated' ? <Trans>(Isolated)</Trans> : <Trans>(Cross)</Trans>;
}

function PositionHeaderTooltip({ label, content }: { label: React.ReactNode; content: React.ReactNode }) {
    return (
        <Tooltip placement="top" trigger="mouseenter focus" content={content} className="!max-w-[360px]">
            <button
                type="button"
                className="font-normal underline decoration-dotted underline-offset-2 outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-highlight"
            >
                {label}
            </button>
        </Tooltip>
    );
}

const MobileAccountCard = memo(function MobileAccountCard({
    id,
    header,
    primary,
    summary,
    summaryClassName,
    actions,
    details,
}: {
    id: string;
    header: React.ReactNode;
    primary: React.ReactNode;
    summary: React.ReactNode;
    summaryClassName?: string;
    /** Always on the card, so the urgent ones never sit behind "Show details". */
    actions?: React.ReactNode;
    details?: React.ReactNode;
}) {
    const [isExpanded, setIsExpanded] = useState(false);
    const detailsId = `${id}-details`;
    return (
        <article className={styles.mobileAccountCard}>
            <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0 flex-1">{header}</div>
                <div className="flex shrink-0 items-center gap-1 text-right">
                    {primary}
                    {details ? (
                        <IconButton
                            icon={ChevronDownIcon}
                            label={isExpanded ? t`Hide details` : t`Show details`}
                            size="lg"
                            aria-expanded={isExpanded}
                            aria-controls={detailsId}
                            iconProps={{
                                className: cn('size-5 transition-transform motion-reduce:transition-none', {
                                    'rotate-180': isExpanded,
                                }),
                            }}
                            className="text-main"
                            onClick={() => setIsExpanded((value) => !value)}
                        />
                    ) : null}
                </div>
            </div>
            <div className={cn(styles.mobileCardSummary, summaryClassName)}>{summary}</div>
            {actions ? <div className={styles.mobileCardActions}>{actions}</div> : null}
            {details && isExpanded ? (
                <div id={detailsId} className={styles.mobileCardDetails}>
                    {details}
                </div>
            ) : null}
        </article>
    );
});

const MobilePositionCards = memo(function MobilePositionCards({
    address,
    positions,
    orders,
    markPriceByCoin,
    szDecimalsByCoin,
    onIntent,
    onTabChange,
    onSelectMarket,
}: {
    address: string;
    positions: PerpsAccountData['assetPositions'];
    orders: PerpsOpenOrdersData;
    markPriceByCoin: ReadonlyMap<string, string>;
    szDecimalsByCoin: ReadonlyMap<string, number>;
    onIntent: (intent: PerpsIntent) => void;
    onTabChange: (tab: PerpsAccountTab) => void;
    onSelectMarket: (coin: string) => void;
}) {
    return (
        <div className={styles.mobileAccountCards}>
            <div className={styles.mobileAccountListHeader}>
                <button
                    type="button"
                    className={styles.mobileAccountListAction}
                    onClick={() => onIntent({ kind: 'close-all' })}
                >
                    <Trans>Close all</Trans>
                </button>
            </div>
            {positions.map(({ position }) => {
                const isLong = new BigNumber(position.szi).gte(0);
                const pnl = new BigNumber(position.unrealizedPnl);
                const fundingPaymentValue = new BigNumber(position.cumFunding.sinceOpen).negated();
                const { tp, sl, hasAttachedTpslOrders } = selectPerpsPositionTpslOrders({
                    coin: position.coin,
                    orders,
                });
                const showAttachedOrders = hasAttachedTpslOrders && !tp && !sl;
                const coin = toDisplayPerpsMarketName(position.coin);
                const coinDisplayName = toPerpsCoinDisplayName(position.coin);
                const szDecimals = szDecimalsByCoin.get(position.coin);
                const positionIntent = { coin, positionId: position.coin };
                const markPrice =
                    szDecimals === undefined
                        ? '--'
                        : formatPerpsPrice(
                              getPositionMarkPrice(
                                  markPriceByCoin.get(position.coin),
                                  position.positionValue,
                                  position.szi,
                              ),
                              szDecimals,
                          );
                return (
                    <MobileAccountCard
                        key={position.coin}
                        id={`perps-mobile-position-${position.coin}`}
                        header={
                            <>
                                <button
                                    type="button"
                                    className="-my-1.5 block max-w-full truncate py-1.5 text-left text-base font-bold leading-5 text-main"
                                    onClick={() => onSelectMarket(coin)}
                                >
                                    {coinDisplayName}
                                </button>
                                <span className="mt-1 inline-flex items-center gap-1 text-xs leading-4 text-third">
                                    <span className={cn('font-semibold', isLong ? 'text-success' : 'text-fail')}>
                                        {isLong ? <Trans>Long</Trans> : <Trans>Short</Trans>}
                                    </span>
                                    <span>·</span>
                                    <span>{position.leverage.value}x</span>
                                    <PerpsPositionShareButton
                                        className="-my-1.5"
                                        position={position}
                                        markPrice={getPositionMarkPrice(
                                            markPriceByCoin.get(position.coin),
                                            position.positionValue,
                                            position.szi,
                                        )}
                                        szDecimals={szDecimals}
                                        address={address}
                                    />
                                </span>
                            </>
                        }
                        primary={
                            <div className={pnl.isNegative() ? 'text-fail' : 'text-success'}>
                                <span className="block text-sm font-bold leading-5">{formatPerpsPnl(pnl)}</span>
                                <span className="block text-xs leading-4">
                                    {formatPositionReturnOnEquity(position.returnOnEquity)}
                                </span>
                            </div>
                        }
                        summary={
                            <>
                                <MobileField
                                    label={<Trans>Size</Trans>}
                                    value={
                                        szDecimals === undefined
                                            ? '--'
                                            : formatPerpsSize(new BigNumber(position.szi).abs(), szDecimals)
                                    }
                                />
                                <MobileField
                                    label={<Trans>Value</Trans>}
                                    value={formatPerpsUsd(position.positionValue)}
                                />
                                <MobileField
                                    label={<Trans>Liq. Price</Trans>}
                                    value={
                                        <LiquidationPrice
                                            liquidationPrice={position.liquidationPx}
                                            markPrice={getPositionMarkPrice(
                                                markPriceByCoin.get(position.coin),
                                                position.positionValue,
                                                position.szi,
                                            )}
                                            isLong={isLong}
                                            szDecimals={szDecimals}
                                        />
                                    }
                                />
                                <MobileField
                                    label={<Trans>Entry Price</Trans>}
                                    value={
                                        szDecimals === undefined ? '--' : formatPerpsPrice(position.entryPx, szDecimals)
                                    }
                                />
                                <MobileField label={<Trans>Mark Price</Trans>} value={markPrice} />
                                <MobileField
                                    label={<Trans>TP/SL</Trans>}
                                    value={
                                        showAttachedOrders ? (
                                            <button
                                                type="button"
                                                className="text-highlight"
                                                onClick={() => onTabChange('orders')}
                                            >
                                                <Trans>View orders</Trans>
                                            </button>
                                        ) : (
                                            <span>
                                                <span className="text-success">
                                                    {tp && szDecimals !== undefined
                                                        ? formatPerpsPrice(tp.triggerPx, szDecimals)
                                                        : '--'}
                                                </span>{' '}
                                                /{' '}
                                                <span className="text-fail">
                                                    {sl && szDecimals !== undefined
                                                        ? formatPerpsPrice(sl.triggerPx, szDecimals)
                                                        : '--'}
                                                </span>
                                            </span>
                                        )
                                    }
                                />
                            </>
                        }
                        summaryClassName={styles.mobileCardSummaryWide}
                        actions={
                            <>
                                <button
                                    type="button"
                                    className={styles.mobileCardSecondaryAction}
                                    onClick={() => onIntent({ kind: 'edit-tpsl', ...positionIntent })}
                                >
                                    <Trans>Edit TP/SL</Trans>
                                </button>
                                <button
                                    type="button"
                                    className={styles.mobileCardPrimaryAction}
                                    onClick={() => onIntent({ kind: 'market-close', ...positionIntent })}
                                >
                                    <Trans>Market close</Trans>
                                </button>
                            </>
                        }
                        details={
                            <>
                                <div className={styles.mobileCardDetailGrid}>
                                    <MobileField
                                        label={<Trans>Margin</Trans>}
                                        value={
                                            <>
                                                {formatPerpsUsd(position.marginUsed)}{' '}
                                                <MarginModeLabel type={position.leverage.type} />
                                            </>
                                        }
                                    />
                                    <MobileField
                                        label={<Trans>Funding</Trans>}
                                        value={formatPerpsFundingPayment(position.cumFunding.sinceOpen)}
                                        valueClassName={
                                            fundingPaymentValue.isZero()
                                                ? undefined
                                                : fundingPaymentValue.isPositive()
                                                  ? 'text-success'
                                                  : 'text-fail'
                                        }
                                    />
                                </div>
                                <div className={styles.mobileCardActions}>
                                    {position.leverage.type === 'isolated' ? (
                                        <button
                                            type="button"
                                            className={styles.mobileCardSecondaryAction}
                                            onClick={() => onIntent({ kind: 'add-margin', ...positionIntent })}
                                        >
                                            <Trans>Edit margin</Trans>
                                        </button>
                                    ) : null}
                                    <button
                                        type="button"
                                        className={styles.mobileCardSecondaryAction}
                                        onClick={() => onIntent({ kind: 'limit-close', ...positionIntent })}
                                    >
                                        <Trans>Limit close</Trans>
                                    </button>
                                </div>
                            </>
                        }
                    />
                );
            })}
        </div>
    );
});

const MobileOrderCards = memo(function MobileOrderCards({
    orders,
    szDecimalsByCoin,
    orderEdit,
    isPending,
    onChangeEdit,
    onSubmitEdit,
    onIntent,
    onSelectMarket,
    onViewTpsl,
}: {
    orders: PerpsOpenOrdersData;
    szDecimalsByCoin: ReadonlyMap<string, number>;
    orderEdit: OrderEditState | null;
    isPending: boolean;
    onChangeEdit: (state: OrderEditState | null) => void;
    onSubmitEdit: (order: PerpsOpenOrdersData[number], field: PerpsOrderEditField, szDecimals: number) => void;
    onIntent: (intent: PerpsIntent) => void;
    onSelectMarket: (coin: string) => void;
    onViewTpsl: (order: PerpsOpenOrdersData[number]) => void;
}) {
    return (
        <div className={styles.mobileAccountCards}>
            <div className={styles.mobileAccountListHeader}>
                <button
                    type="button"
                    className={styles.mobileAccountListAction}
                    onClick={() => onIntent({ kind: 'cancel-all' })}
                >
                    <Trans>Cancel all</Trans>
                </button>
            </div>
            {orders.map((order) => {
                const presentation = getOpenOrderPresentation(order);
                const coinDisplayName = toPerpsCoinDisplayName(order.coin);
                const hasAttachedTpsl = getOpenOrderTpslChildren(order).length > 0;
                const isLong = presentation.direction === 'long' || presentation.direction === 'close-short';
                const szDecimals = szDecimalsByCoin.get(order.coin);
                const isEditingSize = orderEdit?.orderId === order.oid && orderEdit.field === 'size';
                const isEditingPrice = orderEdit?.orderId === order.oid && orderEdit.field === 'price';
                const formattedSize = szDecimals === undefined ? '--' : formatPerpsSize(order.sz, szDecimals);
                const formattedPrice =
                    presentation.price === undefined ? (
                        <Trans>Market</Trans>
                    ) : szDecimals === undefined ? (
                        '--'
                    ) : (
                        formatPerpsPrice(presentation.price, szDecimals)
                    );
                return (
                    <MobileAccountCard
                        key={order.oid}
                        id={`perps-mobile-order-${order.oid}`}
                        header={
                            <>
                                <button
                                    type="button"
                                    className="-my-1.5 block max-w-full truncate py-1.5 text-left text-base font-bold leading-5 text-main"
                                    onClick={() => onSelectMarket(toDisplayPerpsMarketName(order.coin))}
                                >
                                    {coinDisplayName}
                                </button>
                                <span className="mt-1 flex min-w-0 items-center gap-1 text-xs leading-4 text-third">
                                    <span className={cn('font-semibold', isLong ? 'text-success' : 'text-fail')}>
                                        <OrderDirectionLabel direction={presentation.direction} />
                                    </span>
                                    <span>·</span>
                                    <OrderTypeLabel orderType={order.orderType} />
                                </span>
                            </>
                        }
                        primary={
                            <button
                                type="button"
                                aria-label={t`Cancel order`}
                                className={cn(styles.mobileCardSecondaryAction, 'px-3')}
                                onClick={() =>
                                    onIntent({
                                        kind: 'cancel-order',
                                        coin: toDisplayPerpsMarketName(order.coin),
                                        orderId: String(order.oid),
                                    })
                                }
                            >
                                <Trans>Cancel</Trans>
                            </button>
                        }
                        summary={
                            <>
                                <MobileField
                                    label={<Trans>Size</Trans>}
                                    value={presentation.isClosePosition ? <Trans>Close Position</Trans> : formattedSize}
                                />
                                <MobileField
                                    label={<Trans>Value</Trans>}
                                    value={
                                        presentation.isClosePosition ? (
                                            '--'
                                        ) : presentation.value === undefined ? (
                                            <Trans>Market</Trans>
                                        ) : (
                                            formatPerpsUsd(presentation.value)
                                        )
                                    }
                                />
                                <MobileField label={<Trans>Price</Trans>} value={formattedPrice} />
                                <MobileField label={<Trans>Date</Trans>} value={formatDateTime(order.timestamp)} />
                            </>
                        }
                        details={
                            <>
                                <div className={styles.mobileCardDetailGrid}>
                                    <MobileField
                                        label={<Trans>Original Size</Trans>}
                                        value={
                                            presentation.originalSize === undefined || szDecimals === undefined
                                                ? '--'
                                                : formatPerpsSize(presentation.originalSize, szDecimals)
                                        }
                                    />
                                    <MobileField
                                        label={<Trans>Trigger Conditions</Trans>}
                                        value={<TriggerConditionLabel condition={order.triggerCondition} />}
                                    />
                                    <MobileField
                                        label={<Trans>TP/SL</Trans>}
                                        value={
                                            hasAttachedTpsl ? (
                                                <button
                                                    type="button"
                                                    className="text-highlight"
                                                    onClick={() => onViewTpsl(order)}
                                                >
                                                    <Trans>View</Trans>
                                                </button>
                                            ) : (
                                                '--'
                                            )
                                        }
                                    />
                                    {isEditingSize && orderEdit && szDecimals !== undefined ? (
                                        <MobileField
                                            label={<Trans>New order size</Trans>}
                                            value={
                                                <InlineOrderEdit
                                                    label={t`New order size`}
                                                    field="size"
                                                    szDecimals={szDecimals}
                                                    value={orderEdit.value}
                                                    isValid={isValidOpenOrderEdit(orderEdit.value, 'size', szDecimals)}
                                                    canConfirm={
                                                        !isPending &&
                                                        isValidOpenOrderEdit(orderEdit.value, 'size', szDecimals) &&
                                                        isOpenOrderEditChanged(orderEdit.value, order.sz)
                                                    }
                                                    isPending={isPending}
                                                    onChange={(value) => onChangeEdit({ ...orderEdit, value })}
                                                    onConfirm={() => onSubmitEdit(order, 'size', szDecimals)}
                                                    onCancel={() => onChangeEdit(null)}
                                                />
                                            }
                                        />
                                    ) : null}
                                    {isEditingPrice && orderEdit && szDecimals !== undefined ? (
                                        <MobileField
                                            label={<Trans>New order price</Trans>}
                                            value={
                                                <InlineOrderEdit
                                                    label={t`New order price`}
                                                    field="price"
                                                    szDecimals={szDecimals}
                                                    value={orderEdit.value}
                                                    isValid={isValidOpenOrderEdit(orderEdit.value, 'price', szDecimals)}
                                                    canConfirm={
                                                        !isPending &&
                                                        isValidOpenOrderEdit(orderEdit.value, 'price', szDecimals) &&
                                                        isOpenOrderEditChanged(orderEdit.value, order.limitPx)
                                                    }
                                                    isPending={isPending}
                                                    onChange={(value) => onChangeEdit({ ...orderEdit, value })}
                                                    onConfirm={() => onSubmitEdit(order, 'price', szDecimals)}
                                                    onCancel={() => onChangeEdit(null)}
                                                />
                                            }
                                        />
                                    ) : null}
                                </div>
                                <div className={styles.mobileCardActions}>
                                    {presentation.canEditSize && szDecimals !== undefined ? (
                                        <button
                                            type="button"
                                            disabled={isPending}
                                            className={styles.mobileCardSecondaryAction}
                                            onClick={() =>
                                                onChangeEdit({
                                                    orderId: order.oid,
                                                    field: 'size',
                                                    value: canonicalizeOpenOrderEditValue(order.sz, 'size', szDecimals),
                                                })
                                            }
                                        >
                                            <Trans>Edit size</Trans>
                                        </button>
                                    ) : null}
                                    {presentation.price !== undefined && szDecimals !== undefined ? (
                                        <button
                                            type="button"
                                            disabled={isPending}
                                            className={styles.mobileCardSecondaryAction}
                                            onClick={() =>
                                                onChangeEdit({
                                                    orderId: order.oid,
                                                    field: 'price',
                                                    value: canonicalizeOpenOrderEditValue(
                                                        order.limitPx,
                                                        'price',
                                                        szDecimals,
                                                    ),
                                                })
                                            }
                                        >
                                            <Trans>Edit price</Trans>
                                        </button>
                                    ) : null}
                                </div>
                            </>
                        }
                    />
                );
            })}
        </div>
    );
});

const HISTORY_PAGE_SIZE = 10;

const MobileHistoryCards = memo(function MobileHistoryCards({
    fills,
    szDecimalsByCoin,
    onSelectMarket,
}: {
    fills: PerpsUserFill[];
    szDecimalsByCoin: ReadonlyMap<string, number>;
    onSelectMarket: (coin: string) => void;
}) {
    const [limit, setLimit] = useState(HISTORY_PAGE_SIZE);
    return (
        <div className={styles.mobileAccountCards}>
            {fills.slice(0, limit).map((fill) => {
                const { tradeValue, fee, closedPnl, closedPnlPercent } = buildTradingHistoryFinancials(fill);
                const isBuy = fill.side === 'B';
                const directionClassName = isBuy ? 'text-success' : 'text-fail';
                const szDecimals = szDecimalsByCoin.get(fill.coin);
                const coinDisplayName = toPerpsCoinDisplayName(fill.coin);
                return (
                    <MobileAccountCard
                        key={`${fill.tid}-${fill.time}`}
                        id={`perps-mobile-fill-${fill.tid}-${fill.time}`}
                        header={
                            <>
                                <button
                                    type="button"
                                    className="-my-1.5 block max-w-full truncate py-1.5 text-left text-base font-bold leading-5 text-main"
                                    onClick={() => onSelectMarket(toDisplayPerpsMarketName(fill.coin))}
                                >
                                    {coinDisplayName}
                                </button>
                                <span className="mt-1 flex flex-wrap items-center gap-x-1 text-xs leading-4 text-third">
                                    <span className={cn('font-semibold', directionClassName)}>
                                        <FillDirectionLabel direction={fill.dir} />
                                    </span>
                                    <span>·</span>
                                    <span>{formatDateTime(fill.time)}</span>
                                </span>
                            </>
                        }
                        primary={
                            <div
                                className={
                                    closedPnl?.isPositive()
                                        ? 'text-success'
                                        : closedPnl?.isNegative()
                                          ? 'text-fail'
                                          : 'text-main'
                                }
                            >
                                {closedPnl === null || closedPnlPercent === null ? null : (
                                    <>
                                        <span className="block text-sm font-bold leading-5">
                                            {formatPerpsPnl(closedPnl)}
                                        </span>
                                        <span className="block text-xs leading-4">
                                            {formatSignedPercent(closedPnlPercent)}
                                        </span>
                                    </>
                                )}
                            </div>
                        }
                        summary={
                            <>
                                <MobileField
                                    label={<Trans>Price</Trans>}
                                    value={szDecimals === undefined ? '--' : formatPerpsPrice(fill.px, szDecimals)}
                                />
                                <MobileField
                                    label={<Trans>Size</Trans>}
                                    value={
                                        szDecimals === undefined
                                            ? '--'
                                            : `${formatPerpsSize(fill.sz, szDecimals)} ${coinDisplayName}`
                                    }
                                />
                                <MobileField
                                    label={<Trans>Trade Value</Trans>}
                                    value={`${formatPerpsUsd(tradeValue, { symbol: false })} USDC`}
                                />
                                <MobileField
                                    label={<Trans>Fee</Trans>}
                                    value={formatPerpsUsd(fee)}
                                    valueClassName={fee.isNegative() ? 'text-success' : undefined}
                                />
                            </>
                        }
                    />
                );
            })}
            {fills.length > limit ? (
                <PerpsShowMoreButton onClick={() => setLimit((current) => current + HISTORY_PAGE_SIZE * 2)} />
            ) : null}
        </div>
    );
});

function AuthenticatedPanels({
    address,
    markPriceByCoin,
    tab,
    onTabChange,
    onIntent,
    onModifyOrder,
    onSelectMarket,
}: Required<Props>) {
    const [orderEdit, setOrderEdit] = useState<OrderEditState | null>(null);
    const [tpslOrder, setTpslOrder] = useState<PerpsOpenOrdersData[number] | null>(null);
    const [showOrderActionShadow, setShowOrderActionShadow] = useState(false);
    const ordersTableContainerRef = useRef<HTMLDivElement>(null);
    const isModifyOrderPendingRef = useRef(false);
    const modifyOrderMutation = useMutation({
        mutationFn: onModifyOrder,
        onSuccess: () => setOrderEdit(null),
        onError(error) {
            const reason = error instanceof Error ? error.message : t`Failed to modify order`;
            enqueueErrorMessage(t`Order failed: ${reason}`, { noReport: true });
        },
        onSettled: () => {
            isModifyOrderPendingRef.current = false;
        },
    });
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const accountQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, address, dex),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });
    const orderQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsOpenOrdersQueryOptions(client, address, dex),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });
    const fills = useQuery({
        queryKey: perpsAggregatedFillsQueryKey(address),
        queryFn: ({ signal }) => client.info.userFills({ user: address, aggregateByTime: true }, signal),
        staleTime: Number.POSITIVE_INFINITY,
    });
    const tradingHistory = useMemo(
        () => fills.data?.toSorted((first, second) => second.time - first.time) ?? [],
        [fills.data],
    );
    const positions = useMemo(
        () =>
            sortPerpsPositionsNewestFirst(
                accountQueries.flatMap((query) => query.data?.assetPositions ?? []),
                fills.data ?? [],
            ),
        [accountQueries, fills.data],
    );
    const orders = useMemo(
        () => sortPerpsOrdersNewestFirst(orderQueries.flatMap((query) => query.data ?? [])),
        [orderQueries],
    );
    const accountState = {
        isLoading: accountQueries.some((query) => query.isLoading) || fills.isLoading,
        error: accountQueries.find((query) => query.error)?.error,
    };
    const orderState = {
        isLoading: orderQueries.some((query) => query.isLoading),
        error: orderQueries.find((query) => query.error)?.error,
    };
    const counts = { positions: positions.length, orders: orders.length };
    const szDecimalsByCoin = useMemo(
        () =>
            new Map(
                (markets.data ?? []).flatMap((metadata) =>
                    metadata.universe.map((coin) => [coin.name, coin.szDecimals] as const),
                ),
            ),
        [markets.data],
    );
    // Comments and Top Traders need no account data (they render without a wallet), so they have no loading/error state.
    const activeQuery =
        tab === 'positions' ? accountState : tab === 'orders' ? orderState : tab === 'history' ? fills : null;
    const tableContainerClassName = cn(
        styles.accountTable,
        styles.hideVerticalScrollbar,
        'relative overflow-auto',
        webkitScrollbarClassName,
    );
    const updateOrderActionShadow = useCallback(() => {
        const container = ordersTableContainerRef.current;
        if (!container) return;
        const hiddenContentWidth = container.scrollWidth - container.clientWidth - container.scrollLeft;
        setShowOrderActionShadow(hiddenContentWidth > 1);
    }, []);

    useEffect(() => {
        if (tab !== 'orders') return;
        const container = ordersTableContainerRef.current;
        if (!container) return;
        updateOrderActionShadow();
        const resizeObserver = new ResizeObserver(updateOrderActionShadow);
        resizeObserver.observe(container);
        return () => resizeObserver.disconnect();
    }, [orders.length, tab, updateOrderActionShadow]);

    const orderActionColumnClassName = 'sticky right-0 bg-primaryBottom px-2 text-right';
    const orderActionShadow = showOrderActionShadow ? (
        <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 -left-3 w-3 bg-gradient-to-l from-[rgba(34,33,47,0.12)] to-transparent"
        />
    ) : null;
    const handleSubmitOrderEdit = (
        order: PerpsOpenOrdersData[number],
        field: PerpsOrderEditField,
        szDecimals: number,
    ) => {
        if (!orderEdit || !isValidOpenOrderEdit(orderEdit.value, field, szDecimals)) return;
        const canonicalValue = canonicalizeOpenOrderEditValue(orderEdit.value, field, szDecimals);
        const currentValue = field === 'size' ? order.sz : order.limitPx;
        if (!isOpenOrderEditChanged(canonicalValue, currentValue) || isModifyOrderPendingRef.current) return;
        isModifyOrderPendingRef.current = true;
        modifyOrderMutation.mutate({
            kind: 'modify-order',
            coin: toDisplayPerpsMarketName(order.coin),
            orderId: String(order.oid),
            field,
            value: canonicalValue,
        });
    };

    return (
        <section className={cn(styles.accountPanel, 'bg-primaryBottom text-main')}>
            <AccountTabs
                tab={tab}
                counts={counts}
                summary={
                    <>
                        <AccountSummary positions={positions} />
                        <PerpsWeeklyRecapButton address={address} fills={fills.data} />
                    </>
                }
                onChange={onTabChange}
            />
            {activeQuery?.isLoading ? (
                <EmptyState>
                    <Trans>Loading account data…</Trans>
                </EmptyState>
            ) : null}
            {activeQuery?.error ? (
                <EmptyState>
                    <span role="alert">
                        <Trans>Failed to load account data</Trans>
                    </span>
                </EmptyState>
            ) : null}
            {!activeQuery?.isLoading && !activeQuery?.error && tab === 'orders' ? (
                orders.length ? (
                    <>
                        <MobileOrderCards
                            orders={orders}
                            szDecimalsByCoin={szDecimalsByCoin}
                            orderEdit={orderEdit}
                            isPending={modifyOrderMutation.isPending}
                            onChangeEdit={setOrderEdit}
                            onSubmitEdit={handleSubmitOrderEdit}
                            onIntent={onIntent}
                            onSelectMarket={onSelectMarket}
                            onViewTpsl={setTpslOrder}
                        />
                        <div
                            ref={ordersTableContainerRef}
                            className={cn(styles.desktopAccountTable, tableContainerClassName)}
                            onScroll={updateOrderActionShadow}
                        >
                            <table className="w-full min-w-[1080px] table-fixed text-left text-small">
                                <thead className="sticky top-0 z-20 h-[41px] border-b border-line bg-primaryBottom text-second">
                                    <tr>
                                        <th className="w-[14%] pl-4 pr-1 font-normal">
                                            <Trans>Date</Trans>
                                        </th>
                                        <th className="w-[8%] font-normal">
                                            <Trans>Type</Trans>
                                        </th>
                                        <th className="w-[9%] font-normal">
                                            <Trans>Market</Trans>
                                        </th>
                                        <th className="w-[13%] font-normal">
                                            <Trans>Size</Trans>
                                        </th>
                                        <th className="w-[9%] whitespace-nowrap pr-3 font-normal">
                                            <Trans>Original Size</Trans>
                                        </th>
                                        <th className="w-[8%] pl-3 font-normal">
                                            <Trans>Value</Trans>
                                        </th>
                                        <th className="w-[11%] font-normal">
                                            <Trans>Price</Trans>
                                        </th>
                                        <th className="w-[12%] whitespace-nowrap font-normal">
                                            <Trans>Trigger Conditions</Trans>
                                        </th>
                                        <th className="w-[8%] font-normal">
                                            <Trans>TP/SL</Trans>
                                        </th>
                                        <th className={cn(orderActionColumnClassName, 'z-30 w-[8%] font-normal')}>
                                            {orderActionShadow}
                                            <button
                                                type="button"
                                                className="text-highlight"
                                                onClick={() => onIntent({ kind: 'cancel-all' })}
                                            >
                                                <Trans>Cancel all</Trans>
                                            </button>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map((order) => {
                                        const presentation = getOpenOrderPresentation(order);
                                        const coinDisplayName = toPerpsCoinDisplayName(order.coin);
                                        const hasAttachedTpsl = getOpenOrderTpslChildren(order).length > 0;
                                        const isLong =
                                            presentation.direction === 'long' ||
                                            presentation.direction === 'close-short';
                                        const szDecimals = szDecimalsByCoin.get(order.coin);
                                        const isEditingSize =
                                            orderEdit?.orderId === order.oid && orderEdit.field === 'size';
                                        const isEditingPrice =
                                            orderEdit?.orderId === order.oid && orderEdit.field === 'price';
                                        return (
                                            <tr key={order.oid} className="h-[60px] border-b border-line text-sm">
                                                <td className="whitespace-nowrap pl-4 pr-1">
                                                    {formatDateTime(order.timestamp)}
                                                </td>
                                                <td>
                                                    <span className="block">
                                                        <OrderTypeLabel orderType={order.orderType} />
                                                    </span>
                                                    <span className="block">
                                                        <OrderDirectionLabel direction={presentation.direction} />
                                                    </span>
                                                </td>
                                                <td className="pr-2">
                                                    <button
                                                        type="button"
                                                        title={coinDisplayName}
                                                        className={cn(
                                                            'block max-w-full truncate font-bold',
                                                            isLong ? 'text-success' : 'text-fail',
                                                        )}
                                                        onClick={() =>
                                                            onSelectMarket(toDisplayPerpsMarketName(order.coin))
                                                        }
                                                    >
                                                        {coinDisplayName}
                                                    </button>
                                                </td>
                                                <td>
                                                    {presentation.isClosePosition ? (
                                                        <Trans>Close Position</Trans>
                                                    ) : isEditingSize && orderEdit && szDecimals !== undefined ? (
                                                        <InlineOrderEdit
                                                            label={t`New order size`}
                                                            field="size"
                                                            szDecimals={szDecimals}
                                                            value={orderEdit.value}
                                                            isValid={
                                                                szDecimals !== undefined &&
                                                                isValidOpenOrderEdit(
                                                                    orderEdit.value,
                                                                    'size',
                                                                    szDecimals,
                                                                )
                                                            }
                                                            canConfirm={
                                                                !modifyOrderMutation.isPending &&
                                                                szDecimals !== undefined &&
                                                                isValidOpenOrderEdit(
                                                                    orderEdit.value,
                                                                    'size',
                                                                    szDecimals,
                                                                ) &&
                                                                isOpenOrderEditChanged(orderEdit.value, order.sz)
                                                            }
                                                            isPending={modifyOrderMutation.isPending}
                                                            onChange={(value) => setOrderEdit({ ...orderEdit, value })}
                                                            onConfirm={() =>
                                                                handleSubmitOrderEdit(order, 'size', szDecimals)
                                                            }
                                                            onCancel={() => setOrderEdit(null)}
                                                        />
                                                    ) : (
                                                        <div className="flex items-center gap-2 whitespace-nowrap">
                                                            <span>
                                                                {szDecimals === undefined
                                                                    ? '--'
                                                                    : formatPerpsSize(order.sz, szDecimals)}
                                                            </span>
                                                            {presentation.canEditSize && szDecimals !== undefined ? (
                                                                <IconButton
                                                                    icon={EditIcon}
                                                                    label={t`Edit order size`}
                                                                    size="sm"
                                                                    className="-my-1.5"
                                                                    disabled={modifyOrderMutation.isPending}
                                                                    onClick={() =>
                                                                        setOrderEdit({
                                                                            orderId: order.oid,
                                                                            field: 'size',
                                                                            value: canonicalizeOpenOrderEditValue(
                                                                                order.sz,
                                                                                'size',
                                                                                szDecimals,
                                                                            ),
                                                                        })
                                                                    }
                                                                />
                                                            ) : null}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="pr-3">
                                                    {presentation.originalSize === undefined
                                                        ? '--'
                                                        : szDecimals === undefined
                                                          ? '--'
                                                          : formatPerpsSize(presentation.originalSize, szDecimals)}
                                                </td>
                                                <td className="pl-3">
                                                    {presentation.isClosePosition ? (
                                                        '--'
                                                    ) : presentation.value === undefined ? (
                                                        <Trans>Market</Trans>
                                                    ) : (
                                                        formatPerpsUsd(presentation.value)
                                                    )}
                                                </td>
                                                <td>
                                                    {isEditingPrice && orderEdit && szDecimals !== undefined ? (
                                                        <InlineOrderEdit
                                                            label={t`New order price`}
                                                            field="price"
                                                            szDecimals={szDecimals}
                                                            value={orderEdit.value}
                                                            isValid={
                                                                szDecimals !== undefined &&
                                                                isValidOpenOrderEdit(
                                                                    orderEdit.value,
                                                                    'price',
                                                                    szDecimals,
                                                                )
                                                            }
                                                            canConfirm={
                                                                !modifyOrderMutation.isPending &&
                                                                szDecimals !== undefined &&
                                                                isValidOpenOrderEdit(
                                                                    orderEdit.value,
                                                                    'price',
                                                                    szDecimals,
                                                                ) &&
                                                                isOpenOrderEditChanged(orderEdit.value, order.limitPx)
                                                            }
                                                            isPending={modifyOrderMutation.isPending}
                                                            onChange={(value) => setOrderEdit({ ...orderEdit, value })}
                                                            onConfirm={() =>
                                                                handleSubmitOrderEdit(order, 'price', szDecimals)
                                                            }
                                                            onCancel={() => setOrderEdit(null)}
                                                        />
                                                    ) : (
                                                        <div className="flex items-center gap-2 whitespace-nowrap">
                                                            <span>
                                                                {presentation.price === undefined ? (
                                                                    <Trans>Market</Trans>
                                                                ) : szDecimals === undefined ? (
                                                                    '--'
                                                                ) : (
                                                                    formatPerpsPrice(presentation.price, szDecimals)
                                                                )}
                                                            </span>
                                                            {presentation.price === undefined ||
                                                            szDecimals === undefined ? null : (
                                                                <IconButton
                                                                    icon={EditIcon}
                                                                    label={t`Edit order price`}
                                                                    size="sm"
                                                                    className="-my-1.5"
                                                                    disabled={modifyOrderMutation.isPending}
                                                                    onClick={() =>
                                                                        setOrderEdit({
                                                                            orderId: order.oid,
                                                                            field: 'price',
                                                                            value: canonicalizeOpenOrderEditValue(
                                                                                order.limitPx,
                                                                                'price',
                                                                                szDecimals,
                                                                            ),
                                                                        })
                                                                    }
                                                                />
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    <TriggerConditionLabel condition={order.triggerCondition} />
                                                </td>
                                                <td>
                                                    {hasAttachedTpsl ? (
                                                        <button
                                                            type="button"
                                                            className="font-medium text-highlight"
                                                            onClick={() => setTpslOrder(order)}
                                                        >
                                                            <Trans>View</Trans>
                                                        </button>
                                                    ) : (
                                                        '--'
                                                    )}
                                                </td>
                                                <td className={cn(orderActionColumnClassName, 'z-10 w-[9%]')}>
                                                    {orderActionShadow}
                                                    <IconButton
                                                        icon={DeleteIcon}
                                                        label={t`Cancel order`}
                                                        size="sm"
                                                        className="-my-1.5 ml-auto text-second"
                                                        onClick={() =>
                                                            onIntent({
                                                                kind: 'cancel-order',
                                                                coin: toDisplayPerpsMarketName(order.coin),
                                                                orderId: String(order.oid),
                                                            })
                                                        }
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <EmptyState settled description={<Trans>Resting limit and TP/SL orders show up here.</Trans>}>
                        <Trans>No open orders</Trans>
                    </EmptyState>
                )
            ) : null}
            {!activeQuery?.isLoading && !activeQuery?.error && tab === 'positions' ? (
                positions.length ? (
                    <>
                        <MobilePositionCards
                            address={address}
                            positions={positions}
                            orders={orders}
                            markPriceByCoin={markPriceByCoin}
                            szDecimalsByCoin={szDecimalsByCoin}
                            onIntent={onIntent}
                            onTabChange={onTabChange}
                            onSelectMarket={onSelectMarket}
                        />
                        <div className={cn(styles.desktopAccountTable, tableContainerClassName)}>
                            <table className="w-full min-w-[920px] table-fixed text-left text-small">
                                <thead className="sticky top-0 z-20 h-[41px] border-y border-line bg-primaryBottom font-normal leading-[17px] text-second">
                                    <tr>
                                        <th className="w-[10%] px-4 font-normal">
                                            <Trans>Market</Trans>
                                        </th>
                                        <th className="w-[11%] font-normal">
                                            <Trans>Size/Value</Trans>
                                        </th>
                                        <th className="w-[10%] font-normal">
                                            <Trans>Entry Price</Trans>
                                        </th>
                                        <th className="w-[10%] font-normal">
                                            <Trans>Mark Price</Trans>
                                        </th>
                                        <th className="w-[10%] font-normal">
                                            <Trans>Liq. Price</Trans>
                                        </th>
                                        <th className="w-[11%] font-normal">
                                            <PositionHeaderTooltip
                                                label={<Trans>PNL(ROE%)</Trans>}
                                                content={
                                                    <Trans>
                                                        Mark price is used to estimate unrealized PNL. Only trade prices
                                                        are used for realized PNL.
                                                    </Trans>
                                                }
                                            />
                                        </th>
                                        <th className="w-[12%] font-normal">
                                            <PositionHeaderTooltip
                                                label={<Trans>Margin</Trans>}
                                                content={
                                                    <Trans>
                                                        For isolated positions, margin includes unrealized PNL.
                                                    </Trans>
                                                }
                                            />
                                        </th>
                                        <th className="w-[7%] font-normal">
                                            <PositionHeaderTooltip
                                                label={<Trans>Funding</Trans>}
                                                content={
                                                    <Trans>Net funding payments since the position was opened.</Trans>
                                                }
                                            />
                                        </th>
                                        <th className="w-[10%] font-normal">
                                            <Trans>TP/SL</Trans>
                                        </th>
                                        <th className="sticky right-0 z-30 w-[9%] bg-primaryBottom px-4 text-right font-normal">
                                            <button
                                                type="button"
                                                className="text-highlight"
                                                onClick={() => onIntent({ kind: 'close-all' })}
                                            >
                                                <Trans>Close all</Trans>
                                            </button>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {positions.map(({ position }) => {
                                        const isLong = new BigNumber(position.szi).gte(0);
                                        const pnl = new BigNumber(position.unrealizedPnl);
                                        const formattedPnl = formatPerpsPnlUsd(pnl);
                                        const fundingPaymentValue = new BigNumber(
                                            position.cumFunding.sinceOpen,
                                        ).negated();
                                        const fundingPayment = formatPerpsFundingPaymentUsd(
                                            position.cumFunding.sinceOpen,
                                        );
                                        const { tp, sl, hasAttachedTpslOrders } = selectPerpsPositionTpslOrders({
                                            coin: position.coin,
                                            orders,
                                        });
                                        const showAttachedOrders = hasAttachedTpslOrders && !tp && !sl;
                                        const coin = toDisplayPerpsMarketName(position.coin);
                                        const szDecimals = szDecimalsByCoin.get(position.coin);
                                        const positionIntent = { coin, positionId: position.coin };
                                        const margin = formatPerpsMarginUsd(position.marginUsed);
                                        return (
                                            <tr
                                                key={position.coin}
                                                className="relative h-[60px] border-b border-line text-sm leading-[18px] text-main"
                                            >
                                                <td className="relative px-4">
                                                    <span
                                                        aria-hidden
                                                        className={cn(
                                                            'absolute inset-y-px left-0 w-1.5',
                                                            isLong ? 'bg-success' : 'bg-fail',
                                                        )}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="block font-bold"
                                                        onClick={() =>
                                                            onSelectMarket(toDisplayPerpsMarketName(position.coin))
                                                        }
                                                    >
                                                        {toPerpsCoinDisplayName(position.coin)}
                                                    </button>
                                                    <Badge className="mt-1">{position.leverage.value}x</Badge>
                                                </td>
                                                <td>
                                                    <span className="block">
                                                        {szDecimals === undefined
                                                            ? '--'
                                                            : formatPerpsSize(
                                                                  new BigNumber(position.szi).abs(),
                                                                  szDecimals,
                                                              )}
                                                    </span>
                                                    <span className="mt-1 block">
                                                        {formatPerpsUsd(position.positionValue)}
                                                    </span>
                                                </td>
                                                <td>
                                                    {szDecimals === undefined
                                                        ? '--'
                                                        : formatPerpsPrice(position.entryPx, szDecimals)}
                                                </td>
                                                <td>
                                                    {szDecimals === undefined
                                                        ? '--'
                                                        : formatPerpsPrice(
                                                              getPositionMarkPrice(
                                                                  markPriceByCoin.get(position.coin),
                                                                  position.positionValue,
                                                                  position.szi,
                                                              ),
                                                              szDecimals,
                                                          )}
                                                </td>
                                                <td>
                                                    <LiquidationPrice
                                                        liquidationPrice={position.liquidationPx}
                                                        markPrice={getPositionMarkPrice(
                                                            markPriceByCoin.get(position.coin),
                                                            position.positionValue,
                                                            position.szi,
                                                        )}
                                                        isLong={isLong}
                                                        szDecimals={szDecimals}
                                                    />
                                                </td>
                                                <td className={pnl.isNegative() ? 'text-fail' : 'text-success'}>
                                                    <span
                                                        aria-label={formattedPnl.exact}
                                                        title={formattedPnl.exact}
                                                        className="block min-w-0 truncate tabular-nums"
                                                    >
                                                        {formattedPnl.display}
                                                    </span>
                                                    <span className="mt-1 flex items-center gap-1">
                                                        {formatPositionReturnOnEquity(position.returnOnEquity)}
                                                        <PerpsPositionShareButton
                                                            className="-my-1.5"
                                                            position={position}
                                                            markPrice={getPositionMarkPrice(
                                                                markPriceByCoin.get(position.coin),
                                                                position.positionValue,
                                                                position.szi,
                                                            )}
                                                            szDecimals={szDecimals}
                                                            address={address}
                                                        />
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="flex min-w-0 max-w-full items-center gap-0.5">
                                                        <span
                                                            aria-label={margin.exact}
                                                            title={margin.exact}
                                                            className="min-w-0 truncate tabular-nums"
                                                        >
                                                            {margin.display}
                                                        </span>
                                                        <span className="shrink-0 text-xs leading-4 text-third">
                                                            <MarginModeLabel type={position.leverage.type} />
                                                        </span>
                                                        {position.leverage.type === 'isolated' ? (
                                                            <IconButton
                                                                icon={EditIcon}
                                                                label={t`Edit margin`}
                                                                size="sm"
                                                                className="-my-1.5 text-main"
                                                                onClick={() =>
                                                                    onIntent({
                                                                        kind: 'add-margin',
                                                                        ...positionIntent,
                                                                    })
                                                                }
                                                            />
                                                        ) : null}
                                                    </div>
                                                </td>
                                                <td
                                                    className={
                                                        fundingPaymentValue.isZero()
                                                            ? undefined
                                                            : fundingPaymentValue.isPositive()
                                                              ? 'text-success'
                                                              : fundingPaymentValue.isNegative()
                                                                ? 'text-danger'
                                                                : undefined
                                                    }
                                                >
                                                    <span
                                                        aria-label={fundingPayment.exact}
                                                        title={fundingPayment.exact}
                                                        className="block min-w-0 truncate tabular-nums"
                                                    >
                                                        {fundingPayment.display}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="flex items-center justify-between gap-1">
                                                        {showAttachedOrders ? (
                                                            <button
                                                                type="button"
                                                                className="whitespace-nowrap text-highlight"
                                                                onClick={() => onTabChange('orders')}
                                                            >
                                                                <Trans>View orders</Trans>
                                                            </button>
                                                        ) : (
                                                            <div>
                                                                <span className="block whitespace-nowrap text-success">
                                                                    {tp && szDecimals !== undefined
                                                                        ? formatPerpsPrice(tp.triggerPx, szDecimals)
                                                                        : '--'}
                                                                </span>
                                                                <span className="mt-1 block whitespace-nowrap text-fail">
                                                                    {sl && szDecimals !== undefined
                                                                        ? formatPerpsPrice(sl.triggerPx, szDecimals)
                                                                        : '--'}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <IconButton
                                                            icon={EditIcon}
                                                            label={t`Edit TP/SL`}
                                                            size="sm"
                                                            className="-my-1.5"
                                                            onClick={() =>
                                                                onIntent({ kind: 'edit-tpsl', ...positionIntent })
                                                            }
                                                        />
                                                    </div>
                                                </td>
                                                <td className="sticky right-0 z-10 bg-primaryBottom px-4 text-right">
                                                    <div className="flex flex-col items-end gap-2 text-highlight">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onIntent({ kind: 'market-close', ...positionIntent })
                                                            }
                                                        >
                                                            <Trans>Market</Trans>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onIntent({ kind: 'limit-close', ...positionIntent })
                                                            }
                                                        >
                                                            <Trans>Limit</Trans>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <PerpsPositionsEmptyState address={address} onIntent={onIntent} onSelectMarket={onSelectMarket} />
                )
            ) : null}
            {!activeQuery?.isLoading && !activeQuery?.error && tab === 'history' ? (
                tradingHistory.length ? (
                    <>
                        <MobileHistoryCards
                            fills={tradingHistory}
                            szDecimalsByCoin={szDecimalsByCoin}
                            onSelectMarket={onSelectMarket}
                        />
                        <div className={cn(styles.desktopAccountTable, 'overflow-x-auto', visibleScrollbarClassName)}>
                            <div
                                className={cn(
                                    styles.accountTable,
                                    'no-scrollbar min-w-[860px] overflow-y-auto overflow-x-hidden',
                                )}
                            >
                                <table className="w-full table-fixed text-left text-small">
                                    <thead className="sticky top-0 z-20 h-[41px] border-y border-line bg-primaryBottom font-normal leading-[17px] text-second">
                                        <tr>
                                            <th className="w-[19%] px-4 font-normal">
                                                <Trans>Date</Trans>
                                            </th>
                                            <th className="w-[12%] font-normal">
                                                <Trans>Direction</Trans>
                                            </th>
                                            <th className="w-[8%] font-normal">
                                                <Trans>Market</Trans>
                                            </th>
                                            <th className="w-[10%] font-normal">
                                                <Trans>Price</Trans>
                                            </th>
                                            <th className="w-[15%] font-normal">
                                                <Trans>Size</Trans>
                                            </th>
                                            <th className="w-[15%] font-normal">
                                                <Trans>Trade Value</Trans>
                                            </th>
                                            <th className="w-[9%] font-normal">
                                                <Trans>Fee</Trans>
                                            </th>
                                            <th className="w-[12%] font-normal">
                                                <PositionHeaderTooltip
                                                    label={<Trans>Closed PNL</Trans>}
                                                    content={
                                                        <Trans>
                                                            Only includes profit or loss realized when a position is
                                                            closed. Trading fees are excluded.
                                                        </Trans>
                                                    }
                                                />
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tradingHistory.map((fill) => {
                                            const { tradeValue, fee, closedPnl, closedPnlPercent } =
                                                buildTradingHistoryFinancials(fill);
                                            const isBuy = fill.side === 'B';
                                            const directionClassName = isBuy ? 'text-success' : 'text-danger';
                                            const szDecimals = szDecimalsByCoin.get(fill.coin);
                                            return (
                                                <tr
                                                    key={`${fill.tid}-${fill.time}`}
                                                    className="h-[60px] border-b border-line text-sm leading-[18px] text-main"
                                                >
                                                    <td className="whitespace-nowrap px-4">
                                                        {formatDateTime(fill.time)}
                                                    </td>
                                                    <td className={directionClassName}>
                                                        <FillDirectionLabel direction={fill.dir} />
                                                    </td>
                                                    <td className={directionClassName}>
                                                        <button
                                                            type="button"
                                                            className="font-bold"
                                                            onClick={() =>
                                                                onSelectMarket(toDisplayPerpsMarketName(fill.coin))
                                                            }
                                                        >
                                                            {toPerpsCoinDisplayName(fill.coin)}
                                                        </button>
                                                    </td>
                                                    <td>
                                                        {szDecimals === undefined
                                                            ? '--'
                                                            : formatPerpsPrice(fill.px, szDecimals)}
                                                    </td>
                                                    <td>
                                                        {szDecimals === undefined
                                                            ? '--'
                                                            : formatPerpsSize(fill.sz, szDecimals)}{' '}
                                                        {toPerpsCoinDisplayName(fill.coin)}
                                                    </td>
                                                    <td>{formatPerpsUsd(tradeValue, { symbol: false })} USDC</td>
                                                    <td className={fee.isNegative() ? 'text-success' : 'text-main'}>
                                                        {formatPerpsUsd(fee)}
                                                    </td>
                                                    <td
                                                        className={
                                                            closedPnl?.isPositive()
                                                                ? 'text-success'
                                                                : closedPnl?.isNegative()
                                                                  ? 'text-danger'
                                                                  : 'text-main'
                                                        }
                                                    >
                                                        {closedPnl === null || closedPnlPercent === null ? (
                                                            '--'
                                                        ) : (
                                                            <>
                                                                <span className="block">
                                                                    {formatPerpsPnl(closedPnl)}
                                                                </span>
                                                                <span className="mt-1 block">
                                                                    {formatSignedPercent(closedPnlPercent)}
                                                                </span>
                                                            </>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : (
                    <EmptyState settled description={<Trans>Your filled trades show up here.</Trans>}>
                        <Trans>No trading history</Trans>
                    </EmptyState>
                )
            ) : null}
            <PerpsTpslDetailsModal
                coin={tpslOrder ? toPerpsCoinDisplayName(tpslOrder.coin) : ''}
                open={tpslOrder !== null}
                order={tpslOrder}
                szDecimals={tpslOrder ? szDecimalsByCoin.get(tpslOrder.coin) : undefined}
                onClose={() => setTpslOrder(null)}
            />
        </section>
    );
}

export const PerpsAccountPanels = memo(function PerpsAccountPanels({
    address,
    markPriceByCoin,
    tab,
    onTabChange,
    onIntent,
    onModifyOrder,
    onSelectMarket,
}: Props) {
    const isLoginFirefly = useIsLoginFirefly();

    if (address)
        return (
            <AuthenticatedPanels
                address={address}
                markPriceByCoin={markPriceByCoin}
                tab={tab}
                onTabChange={onTabChange}
                onIntent={onIntent}
                onModifyOrder={onModifyOrder}
                onSelectMarket={onSelectMarket}
            />
        );
    return (
        <section className={cn(styles.accountPanel, 'bg-primaryBottom text-main')}>
            <AccountTabs tab={tab} counts={{ positions: 0, orders: 0 }} onChange={onTabChange} />
            <div className="shrink-0 overflow-x-auto">
                <table className={cn(styles.unauthenticatedAccountTable, 'w-full table-fixed text-left text-small')}>
                    <thead className="h-[41px] border-b border-line text-second">
                        <tr>
                            <th className="px-4 font-normal">
                                <Trans>Date</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>Type</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>Market</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>Size</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>Original Size</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>Value</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>Price</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>Trigger Conditions</Trans>
                            </th>
                            <th className="font-normal">
                                <Trans>TP/SL</Trans>
                            </th>
                        </tr>
                    </thead>
                </table>
            </div>
            <EmptyState>
                <button
                    type="button"
                    className="font-semibold text-highlight"
                    onClick={() => onIntent({ kind: 'account' })}
                >
                    {isLoginFirefly ? (
                        <Trans>Connect your wallet to view positions</Trans>
                    ) : (
                        <Trans>Sign in to view positions</Trans>
                    )}
                </button>
            </EmptyState>
        </section>
    );
});
