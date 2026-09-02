'use client';

import PriceArrow from '@dimensiondev/assets/price-arrow.svg';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import {
    type HTMLAttributes,
    lazy,
    memo,
    type ReactNode,
    Suspense,
    useCallback,
    useEffect,
    useState,
} from 'react';

import { fetchPriceChartSeries, fetchPriceChartTokenLogo } from '#/priceChartFetch.js';
import {
    isPriceChartRange,
    isPriceSeriesUp,
    PRICE_CHART_RANGES,
    type PriceChartRange,
    type PriceRecord,
    priceSeriesChangePercent,
    type TradeRecord,
} from '#/priceChartSeries.js';
import { PRICE_CHART_HEIGHT } from '#/SimplePriceChart.js';

const LazyPriceChart = lazy(() => import('#/PriceChart.js').then((module) => ({ default: module.PriceChart })));

export type { PriceChartProps } from '#/PriceChart.js';
export { fetchPriceChartSeries, fetchPriceChartTokenLogo } from '#/priceChartFetch.js';
export { PRICE_CHART_RANGES, type PriceChartRange, type PriceRecord, type TradeRecord } from '#/priceChartSeries.js';
export { PRICE_CHART_HEIGHT } from '#/SimplePriceChart.js';

export interface PriceChartRangeOption {
    id: string;
    label: ReactNode;
}

const RANGE_LABEL: Record<PriceChartRange, ReactNode> = {
    '24h': <Trans>24H</Trans>,
    '7d': <Trans>7D</Trans>,
    '30d': <Trans>30D</Trans>,
};

const DEFAULT_RANGES: PriceChartRangeOption[] = PRICE_CHART_RANGES.map((id) => ({
    id,
    label: RANGE_LABEL[id],
}));

export interface PriceChartCardProps extends HTMLAttributes<HTMLDivElement> {
    ticker: string;
    /** CoinGecko id. When set and `records` is omitted, the card loads Firefly market-chart data. */
    id?: string;
    title?: string;
    price?: string;
    changePercent?: number;
    records?: PriceRecord[];
    range?: string;
    ranges?: readonly PriceChartRangeOption[];
    onRangeChange?: (range: string) => void;
    pending?: boolean;
    empty?: boolean;
    header?: ReactNode;
    beforeChart?: ReactNode;
    afterChart?: ReactNode;
    rangeTrailing?: ReactNode;
    tradeRecords?: TradeRecord[];
    activeTradeHash?: string | null;
    onDotClick?: (tradeHash: string) => void;
    onPointClick?: (record: PriceRecord) => void;
    bordered?: boolean;
    onHover?: (record: PriceRecord | undefined) => void;
}

function ChartPlaceholder() {
    return <div className="bg-bg size-full animate-pulse rounded-lg" />;
}

function TokenLogo({ src, ticker }: { src?: string; ticker: string }) {
    const resource = useResourceFallback([src]);
    const letter = ticker.slice(0, 1).toUpperCase();

    return (
        <span className="relative size-8 shrink-0">
            {!resource.failed && resource.src ? (
                // Coin logos come from CoinGecko via Firefly, not the Next image allowlist.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={resource.src}
                    alt={ticker}
                    className="size-full rounded-full border bg-secondary object-cover"
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            ) : (
                <span className="bg-main text-primaryBottom flex size-full items-center justify-center rounded-full border text-sm font-semibold">
                    {letter}
                </span>
            )}
        </span>
    );
}

export const PriceChartCard = memo(function PriceChartCard({
    ticker,
    id,
    title,
    price,
    changePercent,
    records: recordsProp,
    range: rangeProp,
    ranges: rangesProp,
    onRangeChange,
    pending: pendingProp = false,
    empty: emptyProp,
    header,
    beforeChart,
    afterChart,
    rangeTrailing,
    tradeRecords,
    activeTradeHash,
    onDotClick,
    onPointClick,
    bordered = true,
    onHover,
    className,
    ...rest
}: PriceChartCardProps) {
    const ranges = rangesProp ?? DEFAULT_RANGES;
    const [rangeOverride, setRangeOverride] = useState<string>();
    const [fetched, setFetched] = useState<{ pending: boolean; records: PriceRecord[] }>({
        pending: Boolean(id) && recordsProp === undefined,
        records: [],
    });
    const [logoUrl, setLogoUrl] = useState<string>();
    const [hoverRecord, setHoverRecord] = useState<PriceRecord>();
    const controlled = rangeProp !== undefined && Boolean(onRangeChange);
    const range = controlled ? rangeProp : (rangeOverride ?? rangeProp ?? '7d');
    const shouldFetch = Boolean(id) && recordsProp === undefined;
    const fetchRange = isPriceChartRange(range) ? range : '7d';
    const skipLogoFetch = Boolean(header);

    useEffect(() => {
        if (!id || skipLogoFetch) {
            setLogoUrl(undefined);
            return;
        }
        const controller = new AbortController();
        void fetchPriceChartTokenLogo(id, controller.signal).then(
            (next) => {
                setLogoUrl(next);
            },
            (error: unknown) => {
                if (error instanceof DOMException && error.name === 'AbortError') return;
                setLogoUrl(undefined);
            },
        );
        return () => {
            controller.abort();
        };
    }, [id, skipLogoFetch]);

    useEffect(() => {
        if (!shouldFetch || !id) return;
        const controller = new AbortController();
        setFetched({ pending: true, records: [] });
        void fetchPriceChartSeries(id, fetchRange, controller.signal).then(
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
    }, [id, fetchRange, shouldFetch]);

    const records = recordsProp ?? fetched.records;
    const pending = pendingProp || (shouldFetch && fetched.pending);
    const activeHover =
        hoverRecord && records.some((record) => record.date === hoverRecord.date) ? hoverRecord : undefined;
    const isUp = isPriceSeriesUp(records, activeHover);
    const resolvedChange = priceSeriesChangePercent(records, activeHover) ?? changePercent;
    const resolvedPrice =
        price ?? (records.length ? (formatPrice(records[records.length - 1]?.value) ?? '-') : '-');
    const displayPrice = activeHover ? (formatPrice(activeHover.value) ?? resolvedPrice) : resolvedPrice;
    const empty = emptyProp ?? (!pending && records.length === 0);
    const showRanges = ranges.length > 0 && (shouldFetch || rangeProp !== undefined || rangesProp !== undefined);

    const handleHover = useCallback(
        (record: PriceRecord | undefined) => {
            setHoverRecord(record);
            onHover?.(record);
        },
        [onHover],
    );

    const handleRangeChange = (next: string) => {
        if (!controlled) setRangeOverride(next);
        onRangeChange?.(next);
    };

    return (
        <div
            {...rest}
            className={classNames(
                bordered
                    ? 'border-line bg-lightBg my-4 w-full min-w-0 overflow-hidden rounded-2xl border p-3'
                    : 'flex w-full min-w-0 flex-col',
                className,
            )}
        >
            {header ?? (
                <div className="flex items-center gap-2">
                    <TokenLogo src={logoUrl} ticker={ticker} />
                    <div className="min-w-0">
                        <div className="text-main truncate text-lg leading-6 font-bold uppercase">{ticker}</div>
                        {title ? <div className="text-second truncate text-sm leading-5">{title}</div> : null}
                    </div>
                </div>
            )}
            <div className="mt-[18px] flex flex-col gap-2 leading-[22px]">
                <div className="text-2xl font-bold">
                    $<ShrankPrice shrank={displayPrice} />
                </div>
                <div className="flex min-h-[22.5px] items-center">
                    {isUp === undefined ? null : (
                        <>
                            <PriceArrow
                                width={20}
                                height={20}
                                className={isUp ? 'text-success' : 'text-fail rotate-180'}
                            />
                            <span className={isUp ? 'text-medium text-success' : 'text-medium text-fail'}>
                                {resolvedChange === undefined ? '--%' : `${resolvedChange.toFixed(2)}%`}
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
            {beforeChart}
            <div
                className={classNames(
                    'no-scrollbar flex items-center justify-center overflow-auto',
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
                        <LazyPriceChart
                            records={records}
                            className="size-full"
                            tradeRecords={tradeRecords}
                            activeTradeHash={activeTradeHash}
                            onHover={handleHover}
                            onDotClick={onDotClick}
                            onPointClick={onPointClick}
                        />
                    </Suspense>
                )}
            </div>
            {afterChart}
            {showRanges ? (
                <div className={classNames('flex', rangeTrailing ? 'gap-2.5' : 'mt-3 gap-2')}>
                    <div className="flex gap-2">
                        {ranges.map((next) => (
                            <ClickableButton
                                key={next.id}
                                className={classNames(
                                    'h-6 min-w-10 rounded-lg px-2',
                                    range === next.id
                                        ? 'bg-input text-main light rounded-[18px] font-bold'
                                        : 'text-secondary bg-transparent',
                                )}
                                onClick={() => handleRangeChange(next.id)}
                            >
                                {next.label}
                            </ClickableButton>
                        ))}
                    </div>
                    {rangeTrailing ? <div className="ml-auto">{rangeTrailing}</div> : null}
                </div>
            ) : null}
        </div>
    );
});
