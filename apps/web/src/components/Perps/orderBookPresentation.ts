import { getOrderBookTickSteps } from '@dimensiondev/perps-core';
import { formatPerpsDecimal } from '@dimensiondev/perps-core/utils';
import BigNumber from 'bignumber.js';

export type OrderBookUnit = 'USDC' | 'coin';

export interface OrderBookLevel {
    px: string;
    sz: string;
}

export interface OrderBookRow extends OrderBookLevel {
    size: string;
    total: string;
    ratio: number;
}

function levelSize(level: OrderBookLevel, unit: OrderBookUnit) {
    const size = new BigNumber(level.sz);
    return unit === 'USDC' ? new BigNumber(level.px).multipliedBy(size) : size;
}

function cumulativeTotals(rows: OrderBookLevel[], side: 'ask' | 'bid', unit: OrderBookUnit) {
    const totals = Array.from<string>({ length: rows.length }).fill('0');
    let cumulative = new BigNumber(0);

    if (side === 'ask') {
        for (let index = rows.length - 1; index >= 0; index -= 1) {
            cumulative = cumulative.plus(levelSize(rows[index]!, unit));
            totals[index] = cumulative.toFixed();
        }
    } else {
        for (let index = 0; index < rows.length; index += 1) {
            cumulative = cumulative.plus(levelSize(rows[index]!, unit));
            totals[index] = cumulative.toFixed();
        }
    }

    return totals;
}

export function buildOrderBookPresentation(asks: OrderBookLevel[], bids: OrderBookLevel[], unit: OrderBookUnit) {
    const askTotals = cumulativeTotals(asks, 'ask', unit);
    const bidTotals = cumulativeTotals(bids, 'bid', unit);
    const getMaxTotal = (totals: string[]) =>
        totals.reduce((maximum, total) => BigNumber.maximum(maximum, total), new BigNumber(0));
    const toRows = (rows: OrderBookLevel[], totals: string[], maxTotal: BigNumber): OrderBookRow[] =>
        rows.map((level, index) => ({
            ...level,
            size: levelSize(level, unit).toFixed(),
            total: totals[index]!,
            ratio: maxTotal.gt(0) ? new BigNumber(totals[index]!).dividedBy(maxTotal).toNumber() : 0,
        }));
    const bestAsk = new BigNumber(asks.at(-1)?.px ?? '');
    const bestBid = new BigNumber(bids[0]?.px ?? '');
    const spread = bestAsk.minus(bestBid);

    return {
        asks: toRows(asks, askTotals, getMaxTotal(askTotals)),
        bids: toRows(bids, bidTotals, getMaxTotal(bidTotals)),
        spread: spread.isFinite() ? spread.toFixed() : undefined,
        spreadPercent:
            spread.isFinite() && bestBid.gt(0) ? spread.dividedBy(bestBid).multipliedBy(100).toFixed() : undefined,
    };
}

export function getOrderBookStepOptions(referencePrice: string | undefined, szDecimals: number | undefined) {
    const price = new BigNumber(referencePrice ?? '');
    if (!price.isFinite() || price.lte(0) || szDecimals === undefined) return [];
    return getOrderBookTickSteps({ midPrice: price.toFixed(), szDecimals }).map((step, stepIndex) => ({
        stepIndex,
        label: formatPerpsDecimal(step, { useGrouping: false }),
    }));
}

export function getOrderBookRetryDelay(attempt: number) {
    return Math.min(30_000, 1_000 * 2 ** Math.max(0, attempt));
}
