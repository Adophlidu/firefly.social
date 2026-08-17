import BigNumber from 'bignumber.js';

import type { BetsOrderBookItem, MarketOrderBookSpread } from '#/types/prediction.js';

type OrderBookSide = 'asks' | 'bids';

interface AggregatedOrderBookItem extends BetsOrderBookItem {
    notional: BigNumber;
}

export interface OrderBookDisplayItem extends BetsOrderBookItem {
    ratio: number;
    total: number;
}

function aggregateOrderBookItems(
    data: BetsOrderBookItem[],
    side: OrderBookSide,
    spread: MarketOrderBookSpread,
): AggregatedOrderBookItem[] {
    const step = BigNumber(spread).div(100);
    const roundingMode = side === 'asks' ? BigNumber.ROUND_CEIL : BigNumber.ROUND_FLOOR;
    const buckets = new Map<string, AggregatedOrderBookItem>();

    for (const item of data) {
        const price = BigNumber(item.price);
        const size = BigNumber(item.size);
        const bucketPrice = price.div(step).integerValue(roundingMode).times(step);
        const key = bucketPrice.toFixed();
        const existing = buckets.get(key);

        if (existing) {
            existing.size = BigNumber(existing.size).plus(size).toNumber();
            existing.notional = existing.notional.plus(price.times(size));
        } else {
            buckets.set(key, {
                price: bucketPrice.toNumber(),
                size: size.toNumber(),
                notional: price.times(size),
            });
        }
    }

    return [...buckets.values()].sort((left, right) => right.price - left.price);
}

function buildSidePresentation(
    data: BetsOrderBookItem[],
    side: OrderBookSide,
    spread: MarketOrderBookSpread,
): OrderBookDisplayItem[] {
    const aggregated = aggregateOrderBookItems(data, side, spread);
    const totals = Array.from<BigNumber>({ length: aggregated.length });
    let cumulative = BigNumber(0);

    if (side === 'asks') {
        for (let index = aggregated.length - 1; index >= 0; index -= 1) {
            cumulative = cumulative.plus(aggregated[index]!.notional);
            totals[index] = cumulative;
        }
    } else {
        for (let index = 0; index < aggregated.length; index += 1) {
            cumulative = cumulative.plus(aggregated[index]!.notional);
            totals[index] = cumulative;
        }
    }

    const maxTotal = cumulative;

    return aggregated.map(({ notional: _notional, ...item }, index) => ({
        ...item,
        total: totals[index]!.toNumber(),
        ratio: maxTotal.gt(0) ? totals[index]!.div(maxTotal).toNumber() : 0,
    }));
}

export function buildPolymarketOrderBookPresentation(
    asks: BetsOrderBookItem[],
    bids: BetsOrderBookItem[],
    spread: MarketOrderBookSpread,
) {
    return {
        asks: buildSidePresentation(asks, 'asks', spread),
        bids: buildSidePresentation(bids, 'bids', spread),
    };
}
