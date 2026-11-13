'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { type HTMLAttributes, lazy, memo, type ReactNode, Suspense, useCallback, useEffect, useState } from 'react';

import type { LocalCurrencyType } from '#/localCurrency.js';
import { LocalPrice } from '#/LocalPrice.js';
import { NoResultsFallback } from '#/NoResultsFallback.js';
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

export type { LocalCurrencyType } from '#/localCurrency.js';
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
    /** Latest USD price as a number; shown in the reader's currency, hover values included. */
    usd?: number;
    /** Overrides the reader's currency for the numeric price display. */
    currency?: LocalCurrencyType;
    changePercent?: number;
    /** Direction of the latest live-price tick; flashes the price green/red for a moment. */
    priceTrend?: 'up' | 'down';
    records?: PriceRecord[];
    range?: string;
    ranges?: readonly PriceChartRangeOption[];
    onRangeChange?: (range: string) => void;
    pending?: boolean;
    empty?: boolean;
    /** Force the error state (e.g. the token/id isn't supported by the price API). */
    error?: boolean;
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

function TokenLogo({ src, ticker, pending = false }: { src?: string; ticker: string; pending?: boolean }) {
    const resource = useResourceFallback([src]);
    const letter = ticker.slice(0, 1).toUpperCase();
    // Show a pulsing circle while the logo URL is being fetched or the image is still loading,
    // instead of briefly flashing the ticker's first letter.
    const loading = pending || (!!resource.src && resource.loading);

    return (
        <span className="relative size-8 shrink-0">
            {!resource.failed && resource.src ? (
                // Coin logos come from CoinGecko via Firefly, not the Next image allowlist.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={resource.src}
                    alt={ticker}
                    className={cn(
                        'bg-secondary size-full rounded-full border object-cover',
                        loading ? 'opacity-0' : null,
                    )}
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            ) : null}
            {loading ? (
                // Same pulse treatment as the chart placeholder below: bg-bg + animate-pulse.
                <span className="bg-bg absolute inset-0 animate-pulse rounded-full" />
            ) : !resource.src || resource.failed ? (
                <span className="bg-main text-primaryBottom absolute inset-0 flex items-center justify-center rounded-full border text-sm font-semibold">
                    {letter}
                </span>
            ) : null}
        </span>
    );
}

export const PriceChartCard = memo(function PriceChartCard({
    ticker,
    id,
    title,
    price,
    usd,
    currency,
    changePercent,
    priceTrend,
    records: recordsProp,
    range: rangeProp,
    ranges: rangesProp,
    onRangeChange,
    pending: pendingProp = false,
    empty: emptyProp,
    error: errorProp,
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
    const [reloadKey, setReloadKey] = useState(0);
    const [fetched, setFetched] = useState<{ pending: boolean; records: PriceRecord[]; error: boolean }>({
        pending: Boolean(id) && recordsProp === undefined,
        records: [],
        error: false,
    });
    const [logo, setLogo] = useState<{ pending: boolean; url?: string }>(() => ({ pending: Boolean(id) }));
    const [hoverRecord, setHoverRecord] = useState<PriceRecord>();
    const controlled = rangeProp !== undefined && Boolean(onRangeChange);
    const range = controlled ? rangeProp : (rangeOverride ?? rangeProp ?? '7d');
    const shouldFetch = Boolean(id) && recordsProp === undefined;
    const fetchRange = isPriceChartRange(range) ? range : '7d';
    const skipLogoFetch = Boolean(header);

    useEffect(() => {
        if (!id || skipLogoFetch) {
            setLogo({ pending: false, url: undefined });
            return;
        }
        const controller = new AbortController();
        setLogo({ pending: true, url: undefined });
        void fetchPriceChartTokenLogo(id, controller.signal).then(
            (next) => {
                setLogo({ pending: false, url: next });
            },
            (error: unknown) => {
                if (error instanceof DOMException && error.name === 'AbortError') return;
                setLogo({ pending: false, url: undefined });
            },
        );
        return () => {
            controller.abort();
        };
    }, [id, skipLogoFetch]);

    useEffect(() => {
        if (!shouldFetch || !id) return;
        const controller = new AbortController();
        setFetched({ pending: true, records: [], error: false });
        void fetchPriceChartSeries(id, fetchRange, controller.signal).then(
            (records) => {
                setFetched({ pending: false, records, error: false });
            },
            (error: unknown) => {
                if (error instanceof DOMException && error.name === 'AbortError') return;
                // The API rejects unsupported ids/tokens — surface it instead of a blank "no data".
                setFetched({ pending: false, records: [], error: true });
            },
        );
        return () => {
            controller.abort();
        };
    }, [id, fetchRange, shouldFetch, reloadKey]);

    const records = recordsProp ?? fetched.records;
    const pending = pendingProp || (shouldFetch && fetched.pending);
    const activeHover =
        hoverRecord && records.some((record) => record.date === hoverRecord.date) ? hoverRecord : undefined;
    const isUp = isPriceSeriesUp(records, activeHover);
    const resolvedChange = priceSeriesChangePercent(records, activeHover) ?? changePercent;
    // Numeric amounts follow the reader's currency (or the caller's `currency`); a caller-formatted
    // `price` string stays USD and only shows while no number is known.
    const displayUsd =
        activeHover?.value ?? usd ?? (price === undefined ? records[records.length - 1]?.value : undefined);
    const numericDisplay = usd !== undefined || price === undefined;
    const error = errorProp ?? (shouldFetch && fetched.error);
    const empty = emptyProp ?? (!pending && !error && records.length === 0);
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
            className={cn(
                bordered
                    ? 'border-line bg-lightBg my-4 min-w-0 max-w-md overflow-hidden rounded-2xl border p-3'
                    : 'flex w-full min-w-0 flex-col',
                className,
            )}
        >
            {header ?? (
                <div className="flex items-center gap-2">
                    <TokenLogo src={logo.url} ticker={ticker} pending={logo.pending} />
                    <div className="min-w-0">
                        <div className="text-main truncate text-lg font-bold uppercase leading-6">{ticker}</div>
                        {title ? <div className="text-second truncate text-sm leading-5">{title}</div> : null}
                    </div>
                </div>
            )}
            <div className="mt-[18px] flex flex-col gap-2 leading-[22px]">
                <div
                    className={cn(
                        'text-2xl font-bold transition-colors duration-300',
                        priceTrend ? 'animate-price-flash motion-reduce:animate-none' : null,
                        priceTrend === 'up' ? 'text-success' : priceTrend === 'down' ? 'text-fail' : null,
                    )}
                >
                    {displayUsd !== undefined && numericDisplay ? (
                        <LocalPrice usd={displayUsd} currency={currency} />
                    ) : (
                        <>
                            $
                            <ShrankPrice
                                shrank={displayUsd !== undefined ? (formatPrice(displayUsd) ?? '-') : (price ?? '-')}
                            />
                        </>
                    )}
                </div>
                <div className="flex min-h-[22.5px] items-center">
                    {isUp === undefined ? null : (
                        <>
                            <ChevronUpIcon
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
                className={cn(
                    'no-scrollbar flex items-center justify-center overflow-auto',
                    pending ? 'animate-pulse' : null,
                )}
                style={{ height: PRICE_CHART_HEIGHT }}
            >
                {pending ? (
                    <ChartPlaceholder />
                ) : error ? (
                    <div className="text-second flex size-full flex-col items-center justify-center gap-2 text-sm">
                        <Trans>Couldn’t load price data for this token</Trans>
                        {shouldFetch ? (
                            <ClickableButton
                                className="text-main border-line rounded-lg border px-3 py-1 text-sm font-bold"
                                onClick={() => setReloadKey((key) => key + 1)}
                            >
                                <Trans>Retry</Trans>
                            </ClickableButton>
                        ) : null}
                    </div>
                ) : empty ? (
                    <NoResultsFallback size="sm" fill message={<Trans>There is no data available to display</Trans>} />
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
                <div className={cn('flex', rangeTrailing ? 'gap-2.5' : 'mt-3 gap-2')}>
                    <div className="flex items-center gap-2">
                        {ranges.map((next) => (
                            <ClickableButton
                                key={next.id}
                                className={cn(
                                    // 32px to the eye and a 44px touch target on phones; they were 24px (#11829 PG5, L17)
                                    "h-8 min-w-10 rounded-lg px-2 outline-none max-md:relative max-md:after:absolute max-md:after:-inset-y-1.5 max-md:after:inset-x-0 max-md:after:content-['']",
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
