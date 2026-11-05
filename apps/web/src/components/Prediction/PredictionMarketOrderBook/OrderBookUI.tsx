'use client';

import { useForkRef } from '@dimensiondev/hooks/useForkRef';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Plural, Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, type ReactNode, useEffect, useRef } from 'react';

import type { OrderBookDisplayItem } from '#/components/Prediction/PredictionMarketOrderBook/orderBookPresentation.js';
import { toFixedTrimmed } from '#/helpers/polymarket.js';

const ORDER_BOOK_GRID_COLUMNS = 'grid-cols-[minmax(120px,2fr)_minmax(72px,1fr)_minmax(86px,1fr)]';

interface OrderBookUIProps extends HTMLProps<HTMLDivElement> {
    bids: OrderBookDisplayItem[];
    asks: OrderBookDisplayItem[];
    lastPrice: number | null;
    spreads: number | null;
    /** Extreme price levels far from the best price; hidden unless `showFarOrders`. */
    farOrderCount: number;
    showFarOrders: boolean;
    onToggleFarOrders: () => void;
    onPriceClick?: (price: number) => void;
}
interface OrderBookListProps {
    data: OrderBookDisplayItem[];
    emptyMessage: ReactNode;
    side: 'bids' | 'asks';
    onPriceClick?: (price: number) => void;
}

function OrderBookList({ data, emptyMessage, side, onPriceClick }: OrderBookListProps) {
    if (!data.length) {
        return (
            <div className="flex h-10 items-center justify-center text-sm font-semibold text-second">
                {emptyMessage}
            </div>
        );
    }

    const isAsk = side === 'asks';

    return (
        <ul>
            {data.map((item) => (
                <li key={`${side}-${item.price}`} className="h-[22px]">
                    <ClickableButton
                        className={cn(
                            'grid size-full items-center gap-1 text-left',
                            ORDER_BOOK_GRID_COLUMNS,
                            isAsk ? 'hover:bg-danger/10' : 'hover:bg-success/10',
                        )}
                        onClick={() => onPriceClick?.(item.price)}
                    >
                        <div className={cn('relative h-full min-w-0', isAsk ? 'text-danger' : 'text-success')}>
                            {(item.price * 100).toFixed(1)}¢
                            <div
                                className={cn(
                                    'absolute inset-y-0 left-0 transition-all duration-300 ease-in-out',
                                    isAsk ? 'bg-danger/20' : 'bg-success/20',
                                )}
                                style={{
                                    width: `calc(2% + ${item.ratio * 98}%)`,
                                }}
                            />
                        </div>
                        <span className="min-w-0 truncate text-center">{toFixedTrimmed(item.size, 2)}</span>
                        <span className="min-w-0 truncate text-right">${toFixedTrimmed(item.total, 2)}</span>
                    </ClickableButton>
                </li>
            ))}
        </ul>
    );
}

export const OrderBookUI = memo<OrderBookUIProps>(function OrderBookUI({
    bids,
    asks,
    lastPrice,
    spreads,
    farOrderCount,
    showFarOrders,
    onToggleFarOrders,
    onPriceClick,
    ref,
}) {
    const lastPriceRef = useRef<HTMLDivElement>(null);
    const forkedRef = useForkRef(lastPriceRef, ref);

    useEffect(() => {
        lastPriceRef.current?.scrollIntoView({ block: 'center', container: 'nearest' });
    }, [bids, asks]);

    return (
        <div>
            <div className={cn('mb-2 grid items-center gap-1 text-left text-xs text-second', ORDER_BOOK_GRID_COLUMNS)}>
                <span className="min-w-0">
                    <Trans>Price</Trans>
                </span>
                <span className="min-w-0 text-center">
                    <Trans>Shares</Trans>
                </span>
                <span className="min-w-0 text-right">
                    <Trans>Total</Trans>
                </span>
            </div>
            <div className="no-scrollbar max-h-[250px] space-y-2 overflow-y-auto text-xs font-medium">
                <OrderBookList
                    data={asks}
                    side="asks"
                    emptyMessage={<Trans>No asks</Trans>}
                    onPriceClick={onPriceClick}
                />
                <div ref={forkedRef} className="grid h-[14px] grid-cols-2 items-center gap-1 text-third">
                    <span className="min-w-0 truncate">
                        <Trans id="bets-last-price" comment="Last: {lastPrice}">
                            Last: {lastPrice !== null ? `${(lastPrice * 100).toFixed(1)}¢` : '-'}
                        </Trans>
                    </span>
                    <span className="min-w-0 truncate">
                        <Trans>
                            Spread:{' '}
                            {spreads !== null && !!asks.length && !!bids.length
                                ? `${(spreads * 100).toFixed(1)}¢`
                                : '0.0¢'}
                        </Trans>
                    </span>
                </div>
                <OrderBookList
                    data={bids}
                    side="bids"
                    emptyMessage={<Trans>No bids</Trans>}
                    onPriceClick={onPriceClick}
                />
            </div>
            {farOrderCount > 0 ? (
                <ClickableButton
                    className="mt-2 w-full text-center text-xs font-medium text-second hover:underline"
                    onClick={onToggleFarOrders}
                >
                    {showFarOrders ? (
                        <Trans>Hide far orders</Trans>
                    ) : (
                        <Plural value={farOrderCount} one="Show # far order" other="Show # far orders" />
                    )}
                </ClickableButton>
            ) : null}
        </div>
    );
});
