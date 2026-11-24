'use client';

import type { PerpsAddress } from '@dimensiondev/perps-react';
import { Badge } from '@dimensiondev/ui/Badge';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useMemo } from 'react';

import { type PerpsOpenOrder, useReadonlyPerpsClient } from '#/components/Perps/hooks/usePerpsOpenPositions.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { getOpenOrderPresentation } from '#/components/Perps/openOrderPresentation.js';
import { formatPerpsMarketUsd, formatPerpsPnlUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { FillDirectionLabel, OrderDirectionLabel, OrderTypeLabel } from '#/components/Perps/PerpsOrderLabels.js';
import { STALE_TIMES } from '#/constants/query.js';
import { Link } from '#/esm/Link.js';
import type { PerpsRecentTrade } from '#/helpers/perps/computePerpsTradingTraits.js';
import { describePerpsLedgerUpdate, type PerpsLedgerKind } from '#/helpers/perps/describePerpsLedgerUpdate.js';
import { fetchPerpsHistoryPages } from '#/helpers/perps/fetchPerpsHistoryPages.js';

const DAY = 24 * 60 * 60 * 1000;
const FUNDING_WINDOW = DAY;
const TRANSFERS_WINDOW = 90 * DAY;
const MAX_HISTORY_PAGES = 10;
const MAX_TRANSFERS = 50;

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

export function resolvePerpsSignClassName(value: number) {
    return value > 0 ? 'text-success' : value < 0 ? 'text-fail' : 'text-main';
}

function EmptyList({ children }: { children: ReactNode }) {
    return <NoResultsFallback size="md" message={children} />;
}

interface ActivityRowProps {
    icon: ReactNode;
    title: ReactNode;
    time?: number;
    value: ReactNode;
    detail?: ReactNode;
}

/** One line of a Perps profile list: icon, what happened and when, then the amount. */
function ActivityRow({ icon, title, time, value, detail }: ActivityRowProps) {
    return (
        <li className="flex items-center gap-3 py-2.5">
            {icon}
            <div className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm leading-5">{title}</span>
                {time === undefined ? null : (
                    <span className="text-xs leading-4 text-second">{dateTimeFormatter.format(time)}</span>
                )}
            </div>
            <div className="flex shrink-0 flex-col items-end text-right tabular-nums">
                <span className="text-sm leading-5">{value}</span>
                {detail ? <span className="text-xs leading-4 text-second">{detail}</span> : null}
            </div>
        </li>
    );
}

function CoinIcon({ coin }: { coin: string }) {
    return <PerpsCoinIcon aria-hidden coin={coin} name={toPerpsCoinDisplayName(coin)} size={32} />;
}

function CoinLink({ coin }: { coin: string }) {
    return (
        <Link href={toPerpsMarketPath(coin)} className="truncate font-bold text-main hover:underline">
            {toPerpsCoinDisplayName(coin)}
        </Link>
    );
}

function SignedUsd({ value }: { value: number }) {
    const text = formatPerpsPnlUsd(value);
    return (
        <span className={resolvePerpsSignClassName(value)} title={text.exact}>
            {text.display}
        </span>
    );
}

export const RecentTradeRow = memo(function RecentTradeRow({ trade }: { trade: PerpsRecentTrade }) {
    return (
        <ActivityRow
            icon={<CoinIcon coin={trade.coin} />}
            title={
                <>
                    <CoinLink coin={trade.coin} />
                    <span className={trade.side === 'B' ? 'text-success' : 'text-fail'}>
                        <FillDirectionLabel direction={trade.dir} />
                    </span>
                </>
            }
            time={trade.time}
            value={<span className="text-main">{formatPerpsMarketUsd(trade.value).display}</span>}
            // Only a closing trade realizes anything; an opening one has no second line.
            detail={
                trade.closedPnl === null ? undefined : (
                    <>
                        <Trans>PnL</Trans> <SignedUsd value={trade.closedPnl} />
                    </>
                )
            }
        />
    );
});

const OpenOrderRow = memo(function OpenOrderRow({ order }: { order: PerpsOpenOrder }) {
    const presentation = getOpenOrderPresentation(order);
    const isBuy = presentation.direction === 'long' || presentation.direction === 'close-short';
    const name = toPerpsCoinDisplayName(order.coin);
    const isTrigger = order.isTrigger && Number(order.triggerPx) > 0;
    return (
        <ActivityRow
            icon={<CoinIcon coin={order.coin} />}
            title={
                <>
                    <CoinLink coin={order.coin} />
                    <span className={isBuy ? 'text-success' : 'text-fail'}>
                        <OrderDirectionLabel direction={presentation.direction} />
                    </span>
                    <Badge>
                        <OrderTypeLabel orderType={order.orderType} />
                    </Badge>
                </>
            }
            time={order.timestamp}
            value={
                <span className="text-main">
                    {presentation.value === undefined
                        ? presentation.isClosePosition
                            ? t`Entire position`
                            : `${presentation.originalSize ?? order.origSz} ${name}`
                        : formatPerpsMarketUsd(presentation.value).display}
                </span>
            }
            detail={
                isTrigger ? (
                    <Trans>Trigger {order.triggerPx}</Trans>
                ) : presentation.price ? (
                    <Trans>Price {presentation.price}</Trans>
                ) : undefined
            }
        />
    );
});

export const PerpsOpenOrdersList = memo(function PerpsOpenOrdersList({ orders }: { orders: PerpsOpenOrder[] }) {
    if (!orders.length) return <EmptyList>{<Trans>No open orders</Trans>}</EmptyList>;
    return (
        <ul aria-label={t`Open orders`} className="divide-y divide-line">
            {orders.map((order) => (
                <OpenOrderRow key={`${order.coin}:${order.oid}`} order={order} />
            ))}
        </ul>
    );
});

/** Funding paid or received per market over the last day, biggest first. */
export const PerpsFundingList = memo(function PerpsFundingList({ address }: { address: string }) {
    const client = useReadonlyPerpsClient();
    const { data, isLoading, isError } = useQuery({
        queryKey: ['perps', 'profile-funding', address.toLowerCase()],
        queryFn: ({ signal }) =>
            fetchPerpsHistoryPages(
                (startTime) => client.info.userFunding({ user: address as PerpsAddress, startTime }, signal),
                Date.now() - FUNDING_WINDOW,
                MAX_HISTORY_PAGES,
            ),
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const byCoin = useMemo(() => {
        const totals = new Map<string, { usdc: number; payments: number; time: number }>();
        for (const { time, delta } of data?.rows ?? []) {
            const total = totals.get(delta.coin) ?? { usdc: 0, payments: 0, time: 0 };
            totals.set(delta.coin, {
                usdc: total.usdc + (Number(delta.usdc) || 0),
                payments: total.payments + 1,
                time: Math.max(total.time, time),
            });
        }

        return [...totals].toSorted(([, first], [, second]) => Math.abs(second.usdc) - Math.abs(first.usdc));
    }, [data]);
    const total = byCoin.reduce((sum, [, { usdc }]) => sum + usdc, 0);

    if (isLoading) return <Loading />;
    if (isError) return <EmptyList>{<Trans>Hyperliquid data is unavailable right now.</Trans>}</EmptyList>;
    if (!byCoin.length) return <EmptyList>{<Trans>No funding in the last 24 hours</Trans>}</EmptyList>;

    return (
        <div className="flex flex-col gap-1">
            <p className="flex items-baseline justify-between text-sm leading-5 text-second">
                <span>
                    <Trans>Funding, last 24 hours</Trans>
                    {data?.complete ? null : ' *'}
                </span>
                <span className="font-bold tabular-nums">
                    <SignedUsd value={total} />
                </span>
            </p>
            <ul aria-label={t`Funding`} className="divide-y divide-line">
                {byCoin.map(([coin, { usdc, payments, time }]) => (
                    <ActivityRow
                        key={coin}
                        icon={<CoinIcon coin={coin} />}
                        title={<CoinLink coin={coin} />}
                        time={time}
                        value={<SignedUsd value={usdc} />}
                        detail={<Trans>{payments} payments</Trans>}
                    />
                ))}
            </ul>
            {data?.complete ? null : (
                <p className="text-xs leading-4 text-third">
                    <Trans>* Only the earliest payments of the period could be read.</Trans>
                </p>
            )}
        </div>
    );
});

function LedgerKindLabel({ kind, type }: { kind: PerpsLedgerKind; type: string }) {
    switch (kind) {
        case 'deposit':
            return <Trans>Deposit</Trans>;
        case 'withdraw':
            return <Trans>Withdraw</Trans>;
        case 'received':
            return <Trans>Received</Trans>;
        case 'sent':
            return <Trans>Sent</Trans>;
        case 'to-perps':
            return <Trans>Spot to Perps</Trans>;
        case 'to-spot':
            return <Trans>Perps to Spot</Trans>;
        case 'vault-deposit':
            return <Trans>Vault deposit</Trans>;
        case 'vault-withdraw':
            return <Trans>Vault withdrawal</Trans>;
        case 'liquidation':
            return <Trans>Liquidation</Trans>;
        case 'reward':
            return <Trans>Reward</Trans>;
        case 'other':
            return type;
        default:
            safeUnreachable(kind);
            return type;
    }
}

/** Deposits, withdrawals and transfers of the last 90 days, newest first. */
export const PerpsTransfersList = memo(function PerpsTransfersList({ address }: { address: string }) {
    const client = useReadonlyPerpsClient();
    const { data, isLoading, isError } = useQuery({
        queryKey: ['perps', 'profile-transfers', address.toLowerCase()],
        queryFn: ({ signal }) =>
            fetchPerpsHistoryPages(
                (startTime) =>
                    client.info.userNonFundingLedgerUpdates({ user: address as PerpsAddress, startTime }, signal),
                Date.now() - TRANSFERS_WINDOW,
                MAX_HISTORY_PAGES,
            ),
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const entries = useMemo(
        () =>
            (data?.rows ?? [])
                .toReversed()
                .slice(0, MAX_TRANSFERS)
                .map((row) => ({ ...row, entry: describePerpsLedgerUpdate(row.delta, address) })),
        [data, address],
    );

    if (isLoading) return <Loading />;
    if (isError) return <EmptyList>{<Trans>Hyperliquid data is unavailable right now.</Trans>}</EmptyList>;
    if (!entries.length) return <EmptyList>{<Trans>No transfers in the last 90 days</Trans>}</EmptyList>;

    return (
        <ul aria-label={t`Transfers`} className="divide-y divide-line">
            {entries.map(({ hash, time, entry }, index) => (
                <ActivityRow
                    key={`${hash}:${index}`}
                    icon={
                        <span
                            aria-hidden
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lightBg text-xs font-bold text-second"
                        >
                            {entry.amount === undefined ? '•' : entry.amount >= 0 ? '+' : '−'}
                        </span>
                    }
                    title={
                        <span className="font-bold text-main">
                            <LedgerKindLabel kind={entry.kind} type={entry.type} />
                        </span>
                    }
                    time={time}
                    value={
                        entry.amount === undefined ? (
                            '--'
                        ) : entry.token ? (
                            <span className={resolvePerpsSignClassName(entry.amount)}>
                                {entry.amount > 0 ? '+' : ''}
                                {entry.amount} {entry.token}
                            </span>
                        ) : (
                            <SignedUsd value={entry.amount} />
                        )
                    }
                />
            ))}
        </ul>
    );
});
