'use client';

import PriceArrow from '@dimensiondev/assets/price-arrow.svg';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { lazy, memo, type ReactNode, Suspense, useEffect, useState } from 'react';

import { fetchPriceChartSeries } from '#/priceChartFetch.js';
import {
    isPriceSeriesUp,
    PRICE_CHART_RANGES,
    type PriceChartRange,
    type PriceRecord,
    priceSeriesChangePercent,
} from '#/priceChartSeries.js';

const LazySimplePriceChart = lazy(() =>
    import('#/SimplePriceChart.js').then((module) => ({ default: module.SimplePriceChart })),
);

export { fetchPriceChartSeries } from '#/priceChartFetch.js';
export { PRICE_CHART_RANGES, type PriceChartRange, type PriceRecord } from '#/priceChartSeries.js';

export const PRICE_CHART_HEIGHT = 180;

const RANGE_LABEL: Record<PriceChartRange, ReactNode> = {
    '24h': <Trans>24H</Trans>,
    '7d': <Trans>7D</Trans>,
    '30d': <Trans>30D</Trans>,
};

export interface PriceChartCardProps {
    ticker: string;
    /** CoinGecko id. When set and `records` is omitted, the card loads Firefly market-chart data. */
    id?: string;
    title?: string;
    price?: string;
    changePercent?: number;
    records?: PriceRecord[];
    range?: PriceChartRange;
    onRangeChange?: (range: PriceChartRange) => void;
    icon?: ReactNode;
    pending?: boolean;
    className?: string;
}

function ChartPlaceholder() {
    return <div className="bg-bg size-full animate-pulse rounded-lg" />;
}

export const PriceChartCard = memo(function PriceChartCard({
    ticker,
    id,
    title,
    price,
    changePercent,
    records: recordsProp,
    range: rangeProp,
    onRangeChange,
    icon,
    pending: pendingProp = false,
    className,
}: PriceChartCardProps) {
    const [rangeOverride, setRangeOverride] = useState<PriceChartRange>();
    const [fetched, setFetched] = useState<{ pending: boolean; records: PriceRecord[] }>({
        pending: Boolean(id) && recordsProp === undefined,
        records: [],
    });
    const [hoverRecord, setHoverRecord] = useState<PriceRecord>();
    const range = rangeOverride ?? rangeProp ?? '7d';
    const shouldFetch = Boolean(id) && recordsProp === undefined;

    useEffect(() => {
        if (!shouldFetch || !id) return;
        const controller = new AbortController();
        setFetched({ pending: true, records: [] });
        void fetchPriceChartSeries(id, range, controller.signal).then(
            (records) => {
                setFetched({ pending: false, records });
            },
            (error: unknown) => {
                if (error instanceof DOMException && error.name === 'AbortError') return;
                setFetched({ pending: false, records: [] });
            },
        );
        return () => {
            controller.abort();
        };
    }, [id, range, shouldFetch]);

    const records = recordsProp ?? fetched.records;
    const pending = pendingProp || (shouldFetch && fetched.pending);
    const isUp = isPriceSeriesUp(records);
    const resolvedChange = changePercent ?? priceSeriesChangePercent(records);
    const resolvedPrice =
        price ?? (records.length ? (formatPrice(records[records.length - 1]?.value) ?? '-') : '-');
    const activeHover =
        hoverRecord && records.some((record) => record.date === hoverRecord.date) ? hoverRecord : undefined;
    const displayPrice = activeHover ? (formatPrice(activeHover.value) ?? resolvedPrice) : resolvedPrice;
    const empty = !pending && records.length === 0;

    const handleRangeChange = (next: PriceChartRange) => {
        setRangeOverride(next);
        onRangeChange?.(next);
    };

    return (
        <div
            className={classNames(
                'border-line bg-lightBg my-4 w-full min-w-0 overflow-hidden rounded-2xl border p-3',
                className,
            )}
        >
            <div className="flex items-center gap-2">
                {icon}
                <div className="min-w-0">
                    <div className="text-main truncate text-lg leading-6 font-bold uppercase">{ticker}</div>
                    {title ? <div className="text-second truncate text-sm leading-5">{title}</div> : null}
                </div>
            </div>
            <div className="mt-[18px] flex flex-col gap-2 leading-[22px]">
                <div className="text-2xl font-bold">
                    $<ShrankPrice shrank={displayPrice} />
                </div>
                <div className="flex min-h-[22.5px] items-center">
                    {isUp === undefined || resolvedChange === undefined ? null : (
                        <>
                            <PriceArrow
                                width={20}
                                height={20}
                                className={isUp ? 'text-success' : 'text-fail rotate-180'}
                            />
                            <span className={isUp ? 'text-medium text-success' : 'text-medium text-fail'}>
                                {`${Math.abs(resolvedChange).toFixed(2)}%`}
                            </span>
                        </>
                    )}
                    {activeHover ? (
                        <span className="text-secondary ml-2 text-sm">
                            {dayjs(activeHover.date).format('MMM DD, YYYY, hh:mm A')}
                        </span>
                    ) : null}
                </div>
            </div>
            <div
                className={classNames(
                    'no-scrollbar mt-2 flex items-center justify-center overflow-hidden',
                    pending ? 'animate-pulse' : null,
                )}
                style={{ height: PRICE_CHART_HEIGHT }}
            >
                {pending ? (
                    <ChartPlaceholder />
                ) : empty ? (
                    <div className="text-second flex size-full items-center justify-center text-sm">
                        <Trans>There is no data available to display</Trans>
                    </div>
                ) : (
                    <Suspense fallback={<ChartPlaceholder />}>
                        <LazySimplePriceChart records={records} className="size-full" onHover={setHoverRecord} />
                    </Suspense>
                )}
            </div>
            {rangeProp || shouldFetch ? (
                <div className="mt-3 flex gap-2">
                    {PRICE_CHART_RANGES.map((next) => (
                        <ClickableButton
                            key={next}
                            className={classNames(
                                'h-6 min-w-10 rounded-lg px-2',
                                range === next
                                    ? 'bg-input text-main light rounded-[18px] font-bold'
                                    : 'text-secondary bg-transparent',
                            )}
                            onClick={() => handleRangeChange(next)}
                        >
                            {RANGE_LABEL[next]}
                        </ClickableButton>
                    ))}
                </div>
            ) : null}
        </div>
    );
});
