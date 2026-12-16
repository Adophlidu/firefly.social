'use client';

import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { formatPerpsPercent, formatPerpsPrice } from '@dimensiondev/perps-core/utils';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { FilterPopover } from '#/components/FilterPopover.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import {
    buildOrderBookPresentation,
    formatOrderBookExactValue,
    formatOrderBookValue,
    getOrderBookRetryDelay,
    getOrderBookStepOptions,
    type OrderBookRow,
    type OrderBookUnit,
} from '#/components/Perps/orderBookPresentation.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { usePerpsOrderBook } from '#/components/Perps/usePerpsOrderBook.js';

interface Props {
    coin: string;
    szDecimals?: number;
    onSelectPrice(price: string, side: 'ask' | 'bid'): void;
}

interface SelectOption<T extends string | number> {
    label: string;
    value: T;
}

const BOOK_SKELETON_KEYS = ['b0', 'b1', 'b2', 'b3', 'b4'] as const;
const MAX_BOOK_LEVELS = 10;
const MIN_BOOK_LEVELS = 3;
const MIN_ROW_HEIGHT_PX = 20;
const SPREAD_ROW_HEIGHT_PX = 44;
const COMPACT_SPREAD_ROW_HEIGHT_PX = 28;

interface OrderBookSelectProps<T extends string | number> {
    label: string;
    options: Array<SelectOption<T>>;
    value?: T;
    onChange(value: T): void;
}

function OrderBookSelectInner<T extends string | number>({ label, options, value, onChange }: OrderBookSelectProps<T>) {
    const selected = options.find((option) => option.value === value);

    return (
        <FilterPopover
            className="flex-1"
            panelChrome={false}
            buttonProps={{
                'aria-label': label,
                className:
                    'flex h-6 w-full items-center justify-between rounded bg-lightBg px-2 text-xs font-medium text-main outline-none focus-visible:ring-2 focus-visible:ring-highlight max-lg:h-9 max-lg:rounded-lg max-lg:border max-lg:border-line max-lg:px-3',
            }}
            // eslint-disable-next-line react/no-unstable-nested-components -- render prop, not a component
            button={({ open }) => (
                <>
                    <span>{selected?.label ?? '--'}</span>
                    <ChevronDownIcon className={cn('size-4 transition-transform', { 'rotate-180': open })} />
                </>
            )}
            panelProps={{ role: 'listbox', 'aria-label': label }}
            panelClassName="absolute left-0 top-7 z-50 w-full overflow-hidden rounded-lg border border-secondaryLine bg-primaryBottom p-1 shadow-lg dark:shadow-none"
        >
            {({ close }) =>
                options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        role="option"
                        aria-selected={option.value === value}
                        className="flex h-7 w-full items-center rounded px-2 text-left text-xs font-medium text-main hover:bg-lightBg aria-selected:bg-lightBg max-lg:h-11 max-lg:rounded-lg max-lg:px-3 max-lg:text-sm"
                        onClick={() => {
                            onChange(option.value);
                            close();
                        }}
                    >
                        {option.label}
                    </button>
                ))
            }
        </FilterPopover>
    );
}

const OrderBookSelect = memo(OrderBookSelectInner) as typeof OrderBookSelectInner;

interface BookRowsProps {
    rows: OrderBookRow[];
    side: 'ask' | 'bid';
    unit: OrderBookUnit;
    szDecimals?: number;
    onSelectPrice(price: string, side: 'ask' | 'bid'): void;
}

const BookRows = memo(function BookRows({ rows, side, unit, szDecimals, onSelectPrice }: BookRowsProps) {
    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {rows.map((level, index) => {
                const displayPrice = szDecimals === undefined ? level.px : formatPerpsPrice(level.px, szDecimals);
                return (
                    <button
                        // The order book has fixed visual slots; prices update inside them as the market moves.
                        key={`${side}-slot-${index}`}
                        type="button"
                        aria-label={side === 'ask' ? t`Buy at ${displayPrice}` : t`Sell at ${displayPrice}`}
                        className={cn(
                            'relative grid min-h-4 flex-1 grid-cols-[minmax(0,0.9fr)_minmax(0,0.8fr)_minmax(0,1.1fr)] items-center gap-2 border-0 bg-transparent p-0 text-left text-xs font-medium tabular-nums leading-[14px] outline-none focus-visible:ring-2 focus-visible:ring-highlight max-lg:px-1.5',
                            side === 'ask' ? 'hover:bg-fail/10' : 'hover:bg-success/10',
                        )}
                        onClick={() => onSelectPrice(level.px, side)}
                    >
                        <span
                            aria-hidden
                            className={cn(
                                'absolute inset-y-0 left-0 transition-[width] duration-75 ease-linear motion-reduce:transition-none',
                                side === 'ask' ? 'bg-failBg' : 'bg-successBg',
                            )}
                            style={{ width: `${Math.min(100, Math.max(0, level.ratio * 100))}%` }}
                        />
                        <span
                            className={cn(
                                'relative z-1 min-w-0 truncate',
                                side === 'ask' ? 'text-fail' : 'text-success',
                            )}
                        >
                            {szDecimals === undefined ? '--' : displayPrice}
                        </span>
                        <span
                            title={formatOrderBookExactValue(level.size, unit, szDecimals)}
                            className="relative z-1 min-w-0 truncate text-right text-main"
                        >
                            {formatOrderBookValue(level.size, unit, szDecimals)}
                        </span>
                        <span
                            title={formatOrderBookExactValue(level.total, unit, szDecimals)}
                            className="relative z-1 min-w-0 truncate text-right text-main"
                        >
                            {formatOrderBookValue(level.total, unit, szDecimals)}
                        </span>
                    </button>
                );
            })}
        </div>
    );
});

interface PerpsOrderBookContentProps extends Props {
    retryAttempt: number;
    stepIndex: number;
    unit: OrderBookUnit;
    onConnected(): void;
    onRetry(): void;
    onStepIndexChange(value: number): void;
    onUnitChange(value: OrderBookUnit): void;
}

const PerpsOrderBookContent = memo(function PerpsOrderBookContent({
    coin,
    szDecimals,
    onSelectPrice,
    retryAttempt,
    stepIndex,
    unit,
    onConnected,
    onRetry,
    onStepIndexChange,
    onUnitChange,
}: PerpsOrderBookContentProps) {
    const coinDisplayName = toPerpsCoinDisplayName(coin);
    const levelsAreaRef = useRef<HTMLDivElement>(null);
    const isTerminal = useIsLarge();
    const spreadRowHeight = isTerminal ? SPREAD_ROW_HEIGHT_PX : COMPACT_SPREAD_ROW_HEIGHT_PX;
    const [visibleLevels, setVisibleLevels] = useState(MAX_BOOK_LEVELS);
    const { book, levels, isLoading, error } = usePerpsOrderBook(coin, stepIndex, MAX_BOOK_LEVELS);

    useEffect(() => {
        const element = levelsAreaRef.current;
        if (!element || typeof ResizeObserver === 'undefined') return;
        const measure = () => {
            const available = element.clientHeight - spreadRowHeight;
            const perSide = Math.floor(available / 2 / MIN_ROW_HEIGHT_PX);
            setVisibleLevels(Math.max(MIN_BOOK_LEVELS, Math.min(MAX_BOOK_LEVELS, perSide)));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [spreadRowHeight]);

    // Keep the levels closest to the spread when vertical space shrinks:
    // best asks sit at the bottom of the ask list; best bids sit at the top of the bid list.
    const asks = useMemo(() => [...levels.asks.slice(0, visibleLevels)].reverse(), [levels.asks, visibleLevels]);
    const bids = useMemo(() => levels.bids.slice(0, visibleLevels), [levels.bids, visibleLevels]);
    const presentation = useMemo(() => buildOrderBookPresentation(asks, bids, unit), [asks, bids, unit]);
    const referencePrice = Number(bids[0]?.px || asks.at(-1)?.px);
    const referencePriceMagnitude = referencePrice > 0 ? Math.floor(Math.log10(referencePrice)) : undefined;
    const stepReferencePrice = referencePriceMagnitude === undefined ? undefined : 10 ** referencePriceMagnitude;
    const stepOptions = useMemo(
        () =>
            getOrderBookStepOptions(stepReferencePrice?.toString(), szDecimals).map(({ label, stepIndex: value }) => ({
                label,
                value,
            })),
        [stepReferencePrice, szDecimals],
    );
    const unitOptions = useMemo<Array<SelectOption<OrderBookUnit>>>(
        () => [
            { label: 'USDC', value: 'USDC' },
            { label: coinDisplayName, value: 'coin' },
        ],
        [coinDisplayName],
    );

    useEffect(() => {
        if (book) onConnected();
    }, [book, onConnected]);

    useEffect(() => {
        if (!error) return;
        const timer = setTimeout(onRetry, getOrderBookRetryDelay(retryAttempt));
        return () => clearTimeout(timer);
    }, [error, onRetry, retryAttempt]);

    return (
        <section
            data-testid="perps-order-book"
            aria-label={t`Order Book`}
            className={cn(styles.orderBook, 'flex shrink-0 flex-col border-b border-line bg-primaryBottom')}
        >
            <div className={cn(styles.orderBookBody, 'flex min-h-0 flex-1 flex-col pt-2')}>
                <div className="flex h-6 gap-3 max-lg:mb-1 max-lg:h-9 max-lg:gap-2 max-lg:px-1.5">
                    <OrderBookSelect<number>
                        label={t`Select price aggregation`}
                        options={stepOptions}
                        value={stepOptions.length ? stepIndex : undefined}
                        onChange={onStepIndexChange}
                    />
                    <OrderBookSelect<OrderBookUnit>
                        label={t`Select order book unit`}
                        options={unitOptions}
                        value={unit}
                        onChange={onUnitChange}
                    />
                </div>
                <div className="grid h-6 grid-cols-[minmax(0,0.9fr)_minmax(0,0.8fr)_minmax(0,1.1fr)] items-center gap-2 text-xs leading-[14px] text-second max-lg:px-1.5">
                    <span>
                        <Trans>Price</Trans>
                    </span>
                    <span className="text-right">
                        <Trans>Size</Trans>
                    </span>
                    <span className="text-right">
                        <Trans>Total ({unit === 'USDC' ? 'USDC' : coinDisplayName})</Trans>
                    </span>
                </div>
                <div ref={levelsAreaRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
                    {isLoading ? (
                        <div role="status" className="flex min-h-0 flex-1 flex-col gap-1.5 py-1">
                            <span className="sr-only">
                                <Trans>Loading order book…</Trans>
                            </span>
                            {BOOK_SKELETON_KEYS.map((key) => (
                                <Skeleton key={`ask-${key}`} className="h-4 w-full" />
                            ))}
                            <Skeleton className="my-1 h-9 w-full" />
                            {BOOK_SKELETON_KEYS.map((key) => (
                                <Skeleton key={`bid-${key}`} className="h-4 w-full" />
                            ))}
                        </div>
                    ) : null}
                    {error ? (
                        <LoadErrorFallback
                            role="alert"
                            size="sm"
                            fill
                            message={<Trans>Failed to load the order book</Trans>}
                            onRetry={onRetry}
                        />
                    ) : null}
                    {!isLoading && !error ? (
                        <>
                            <BookRows
                                rows={presentation.asks}
                                side="ask"
                                unit={unit}
                                szDecimals={szDecimals}
                                onSelectPrice={onSelectPrice}
                            />
                            <div className="my-1 flex h-9 shrink-0 items-center justify-center bg-lightBg px-2 text-xs leading-[14px] text-main max-lg:my-0.5 max-lg:h-6">
                                <span className="flex items-center gap-2 text-second">
                                    <Trans>Spread</Trans>
                                    <span className="tabular-nums text-main">
                                        {presentation.spread === undefined || szDecimals === undefined
                                            ? '--'
                                            : formatPerpsPrice(presentation.spread, szDecimals)}
                                    </span>
                                    <span className="tabular-nums text-main">
                                        {presentation.spreadPercent === undefined
                                            ? '--'
                                            : formatPerpsPercent(presentation.spreadPercent, {
                                                  decimalPlaces: 3,
                                                  minimumDecimalPlaces: 3,
                                              })}
                                    </span>
                                </span>
                            </div>
                            <BookRows
                                rows={presentation.bids}
                                side="bid"
                                unit={unit}
                                szDecimals={szDecimals}
                                onSelectPrice={onSelectPrice}
                            />
                        </>
                    ) : null}
                    {!isLoading && !error && asks.length === 0 && bids.length === 0 ? (
                        <NoResultsFallback size="sm" fill message={<Trans>No order book data</Trans>} />
                    ) : null}
                </div>
            </div>
        </section>
    );
});

export const PerpsOrderBook = memo(function PerpsOrderBook(props: Props) {
    const [stepIndex, setStepIndex] = useState(0);
    const [unit, setUnit] = useState<OrderBookUnit>('USDC');
    const [subscriptionVersion, setSubscriptionVersion] = useState(0);
    const [retryAttempt, setRetryAttempt] = useState(0);
    const handleRetry = useCallback(() => {
        setRetryAttempt((current) => current + 1);
        setSubscriptionVersion((current) => current + 1);
    }, []);
    const handleConnected = useCallback(() => setRetryAttempt(0), []);

    return (
        <PerpsOrderBookContent
            key={subscriptionVersion}
            {...props}
            retryAttempt={retryAttempt}
            stepIndex={stepIndex}
            unit={unit}
            onConnected={handleConnected}
            onRetry={handleRetry}
            onStepIndexChange={setStepIndex}
            onUnitChange={setUnit}
        />
    );
});
