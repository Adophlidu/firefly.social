'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import { memo, type ReactNode, useState } from 'react';

import { useOpenPerpsOrder } from '#/components/Perps/hooks/useOpenPerpsOrder.js';
import type { PerpsOpenOrder } from '#/components/Perps/hooks/usePerpsOpenPositions.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { getOpenOrderPresentation } from '#/components/Perps/openOrderPresentation.js';
import { formatPerpsMarketUsd, formatPerpsPnlUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { FillDirectionLabel, OrderDirectionLabel, OrderTypeLabel } from '#/components/Perps/PerpsOrderLabels.js';
import { Link } from '#/esm/Link.js';
import type { PerpsRecentTrade } from '#/helpers/perps/computePerpsTradingTraits.js';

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
    const [sizeInCoin, setSizeInCoin] = useState(false);
    const presentation = getOpenOrderPresentation(order);
    const isBuy = presentation.direction === 'long' || presentation.direction === 'close-short';
    const name = toPerpsCoinDisplayName(order.coin);
    const isTrigger = order.isTrigger && Number(order.triggerPx) > 0;
    const rawPrice = isTrigger ? order.triggerPx : order.limitPx;
    const formattedPrice = rawPrice && Number(rawPrice) > 0 ? formatPrice(rawPrice) : undefined;
    const orderPrice: ReactNode = formattedPrice ? (
        <>${renderShrankPrice(formattedPrice)}</>
    ) : (
        (presentation.price ?? '--')
    );
    const filled = BigNumber.max(0, new BigNumber(order.origSz).minus(order.sz));
    const filledDisplay = filled.isZero() ? '0' : filled.toFixed();
    const coinSize = `${presentation.originalSize ?? order.origSz} ${name}`;
    const size = sizeInCoin
        ? { display: coinSize, exact: undefined }
        : presentation.value === undefined
          ? { display: presentation.isClosePosition ? t`Entire position` : coinSize, exact: undefined }
          : formatPerpsMarketUsd(presentation.value);

    const openPerpsOrder = useOpenPerpsOrder();
    const [{ loading: tradeLoading }, handleTrade] = useAsyncFn(
        () => openPerpsOrder(order.coin, isBuy ? 'buy' : 'sell'),
        [openPerpsOrder, order.coin, isBuy],
    );

    return (
        <li className="flex flex-col gap-3 rounded-2xl bg-bg p-3">
            <div className="flex items-center gap-2">
                <PerpsCoinIcon aria-hidden coin={order.coin} name={name} size={28} />
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
                    <Link
                        href={toPerpsMarketPath(order.coin)}
                        className="truncate text-[15px] font-semibold leading-[22px] text-main hover:underline"
                    >
                        {name}
                    </Link>
                    <Badge tone={isBuy ? 'success' : 'danger'}>
                        <OrderDirectionLabel direction={presentation.direction} />
                    </Badge>
                    <Badge>
                        <OrderTypeLabel orderType={order.orderType} />
                    </Badge>
                </div>
                <Tooltip placement="top" content={<Trans>Trade</Trans>}>
                    <button
                        type="button"
                        aria-label={t`Trade`}
                        disabled={tradeLoading}
                        onClick={handleTrade}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-full hover:bg-commonWarn/20 disabled:opacity-50"
                    >
                        <LightningIcon variant="filled" color="#ffb100" width={18} height={18} />
                    </button>
                </Tooltip>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-sm font-semibold tabular-nums leading-5">
                <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="flex items-center gap-1 text-xs font-normal leading-4 text-second">
                        <Trans>Size</Trans>
                        {presentation.value !== undefined ? (
                            <button
                                type="button"
                                aria-label={sizeInCoin ? t`Show size in USD` : t`Show size in ${name}`}
                                className="shrink-0 text-second hover:text-main"
                                onClick={() => setSizeInCoin((value) => !value)}
                            >
                                <TransferIcon width={12} height={12} />
                            </button>
                        ) : null}
                    </dt>
                    <dd className="truncate text-main" title={size.exact ?? size.display}>
                        {size.display}
                    </dd>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs font-normal leading-4 text-second">
                        <Trans>Order Price</Trans>
                    </dt>
                    <dd className="truncate text-main">{orderPrice}</dd>
                </div>
                <div className="flex min-w-0 flex-col items-end gap-0.5 text-right">
                    <dt className="text-xs font-normal leading-4 text-second">
                        <Trans>Filled</Trans>
                    </dt>
                    <dd className="truncate text-main">{filledDisplay}</dd>
                </div>
            </dl>
        </li>
    );
});

export const PerpsOpenOrdersList = memo(function PerpsOpenOrdersList({ orders }: { orders: PerpsOpenOrder[] }) {
    if (!orders.length) return <EmptyList>{<Trans>No open orders</Trans>}</EmptyList>;
    return (
        <ul aria-label={t`Open Orders`} className="flex flex-col gap-3">
            {orders.map((order) => (
                <OpenOrderRow key={`${order.coin}:${order.oid}`} order={order} />
            ))}
        </ul>
    );
});
