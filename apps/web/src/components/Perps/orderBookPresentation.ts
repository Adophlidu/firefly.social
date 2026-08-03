import { getOrderBookTickSteps } from '@dimensiondev/perps-core';
import { formatPerpsDecimal, formatPerpsSize, formatPerpsUsd } from '@dimensiondev/perps-core/utils';
import BigNumber from 'bignumber.js';

import { formatPerpsCompactNumber } from '@/components/Perps/perpsNumberPresentation.js';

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

export function formatOrderBookExactValue(value: string, unit: OrderBookUnit, szDecimals: number | undefined) {
    if (unit === 'USDC') {
        return formatPerpsUsd(value, { decimalPlaces: 2, minimumDecimalPlaces: 0, symbol: false });
    }
    return szDecimals === undefined ? '--' : formatPerpsSize(value, szDecimals);
}

export function formatOrderBookValue(value: string, unit: OrderBookUnit, szDecimals: number | undefined) {
    const exactValue = formatOrderBookExactValue(value, unit, szDecimals);
    if (exactValue === '--') return exactValue;
    return formatPerpsCompactNumber(value) ?? exactValue;
}

function levelSize(level: OrderBookLevel, unit: OrderBookUnit) {
    const size = Number(level.sz);
    return unit === 'USDC' ? Number(level.px) * size : size;
}

function cumulativeTotals(rows: OrderBookLevel[], side: 'ask' | 'bid', unit: OrderBookUnit) {
    const totals = Array.from<number>({ length: rows.length }).fill(0);
    let cumulative = 0;

    if (side === 'ask') {
        for (let index = rows.length - 1; index >= 0; index -= 1) {
            cumulative += levelSize(rows[index]!, unit);
            totals[index] = cumulative;
        }
    } else {
        for (let index = 0; index < rows.length; index += 1) {
            cumulative += levelSize(rows[index]!, unit);
            totals[index] = cumulative;
        }
    }

    return totals;
}

function toDisplayNumber(value: number) {
    return Number(value.toPrecision(15)).toString();
}

export function buildOrderBookPresentation(asks: OrderBookLevel[], bids: OrderBookLevel[], unit: OrderBookUnit) {
    const askTotals = cumulativeTotals(asks, 'ask', unit);
    const bidTotals = cumulativeTotals(bids, 'bid', unit);
    const getMaxTotal = (totals: number[]) => Math.max(0, ...totals);
    const toRows = (rows: OrderBookLevel[], totals: number[], maxTotal: number): OrderBookRow[] =>
        rows.map((level, index) => ({
            ...level,
            size: toDisplayNumber(levelSize(level, unit)),
            total: toDisplayNumber(totals[index]!),
            ratio: maxTotal > 0 ? totals[index]! / maxTotal : 0,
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
