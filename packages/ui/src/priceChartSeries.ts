export interface PriceRecord {
    date: number;
    value: number;
}

export interface TradeRecord {
    chainId: number;
    hash: string;
    value: number | undefined;
    date: number;
    user: {
        name?: string;
        avatar: string;
    };
    amount: string;
    uiAmount: string;
    decimals: number;
    type: 'buy' | 'sell';
}

export const PRICE_CHART_RANGES = ['24h', '7d', '30d'] as const;

export type PriceChartRange = (typeof PRICE_CHART_RANGES)[number];

export const PRICE_CHART_RANGE_DAYS: Record<PriceChartRange, number> = {
    '24h': 1,
    '7d': 7,
    '30d': 30,
};

const TICKER = /^[A-Za-z0-9.$-]{1,24}$/;
const COIN_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isPriceChartRange(value: unknown): value is PriceChartRange {
    return value === '24h' || value === '7d' || value === '30d';
}

export interface PriceChartPayload {
    ticker: string;
    id: string;
    title?: string;
    range: PriceChartRange;
}

export function parsePriceChartPayload(payload: Record<string, unknown>): PriceChartPayload | null {
    const { ticker, id, title, range } = payload;
    if (typeof ticker !== 'string' || !TICKER.test(ticker)) return null;
    if (typeof id !== 'string' || !COIN_ID.test(id)) return null;
    return {
        ticker,
        id,
        title: typeof title === 'string' && title ? title : undefined,
        range: isPriceChartRange(range) ? range : '7d',
    };
}

export function parseMarketChartPrices(prices: unknown): PriceRecord[] {
    if (!Array.isArray(prices)) return [];
    const records: PriceRecord[] = [];
    for (const point of prices) {
        if (!Array.isArray(point) || point.length < 2) continue;
        const date = Number(point[0]);
        const value = Number(point[1]);
        if (!Number.isFinite(date) || !Number.isFinite(value)) continue;
        records.push({ date, value });
    }

    if (records.length === 1) {
        const only = records[0];
        return [{ date: only.date - 1, value: only.value }, only];
    }
    return records;
}

export function isPriceSeriesUp(records: PriceRecord[], endRecord?: PriceRecord): boolean | undefined {
    if (!records.length) return undefined;
    const start = records[0]?.value ?? 0;
    const end = endRecord?.value ?? records[records.length - 1]?.value ?? 0;
    return end > start;
}

export function priceSeriesChangePercent(records: PriceRecord[], endRecord?: PriceRecord): number | undefined {
    const start = records[0]?.value;
    const end = endRecord?.value ?? records[records.length - 1]?.value;
    if (!start || end === undefined) return undefined;
    return ((end - start) / start) * 100;
}
