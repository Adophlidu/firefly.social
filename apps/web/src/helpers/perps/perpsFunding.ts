import BigNumber from 'bignumber.js';

/** Hyperliquid settles funding every hour. */
const PERPS_FUNDING_HOURS_PER_YEAR = 24 * 365;

export const PERPS_FUNDING_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** `userFunding` returns at most this many entries per request; a full page means there may be more. */
export const PERPS_USER_FUNDING_PAGE_SIZE = 500;

/** Which side pays the other at this rate: a positive rate means longs pay shorts. */
export type PerpsFundingPayer = 'longs' | 'shorts' | 'none';

function toFinite(value: BigNumber.Value | null | undefined): BigNumber | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const number = new BigNumber(value);
    return number.isFinite() ? number : undefined;
}

export function getPerpsFundingPayer(rate: BigNumber.Value | null | undefined): PerpsFundingPayer | undefined {
    const value = toFinite(rate);
    if (!value) return undefined;
    if (value.isZero()) return 'none';
    return value.isPositive() ? 'longs' : 'shorts';
}

/** A funding rate paid every `intervalHours`, as the rate of one hour. */
export function toHourlyPerpsFundingRate(rate: BigNumber.Value | null | undefined, intervalHours = 1) {
    const value = toFinite(rate);
    if (!value || !(intervalHours > 0)) return undefined;
    return value.dividedBy(intervalHours);
}

/** The simple (not compounded) yearly rate of an hourly funding rate, as a fraction (0.1 = 10%). */
export function toPerpsFundingApr(hourlyRate: BigNumber.Value | null | undefined) {
    return toFinite(hourlyRate)?.multipliedBy(PERPS_FUNDING_HOURS_PER_YEAR);
}

/** `predictedFundings`: per asset, the next funding of each venue that lists it (`null` when unknown). */
export type PerpsPredictedFundingsResponse = Array<
    [
        asset: string,
        venues: Array<
            [
                venue: string,
                data: { fundingRate: string; nextFundingTime: number; fundingIntervalHours?: number } | null,
            ]
        >,
    ]
>;

export interface PerpsPredictedFunding {
    /** The venue id Hyperliquid reports: `HlPerp`, `BinPerp`, `BybitPerp`, ... */
    venue: string;
    isHyperliquid: boolean;
    /** The rate charged per interval, as reported. */
    rate: string;
    intervalHours: number;
    /** The same rate per hour, so venues with other intervals compare. */
    hourlyRate: string;
    nextFundingTime: number;
}

const HYPERLIQUID_VENUE = 'HlPerp';

/**
 * The predicted next funding of `coin` on every venue that has it, Hyperliquid first. Empty when
 * the asset is not in the response, which is the case of HIP-3 markets (`xyz:NVDA`, ...).
 */
export function pickPerpsPredictedFundings(
    response: PerpsPredictedFundingsResponse | undefined,
    coin: string,
): PerpsPredictedFunding[] {
    const entry = response?.find(([asset]) => asset === coin);
    if (!entry) return [];
    return entry[1]
        .flatMap(([venue, data]) => {
            if (!data) return [];
            const intervalHours = data.fundingIntervalHours ?? (venue === HYPERLIQUID_VENUE ? 1 : 8);
            const hourlyRate = toHourlyPerpsFundingRate(data.fundingRate, intervalHours);
            if (!hourlyRate) return [];
            return [
                {
                    venue,
                    isHyperliquid: venue === HYPERLIQUID_VENUE,
                    rate: data.fundingRate,
                    intervalHours,
                    hourlyRate: hourlyRate.toFixed(),
                    nextFundingTime: data.nextFundingTime,
                },
            ];
        })
        .toSorted((first, second) => Number(second.isHyperliquid) - Number(first.isHyperliquid));
}

/** `BinPerp` reads as `Bin`, so the venues Hyperliquid reports today get their real names. */
export function toPerpsFundingVenueName(venue: string) {
    switch (venue) {
        case HYPERLIQUID_VENUE:
            return 'Hyperliquid';
        case 'BinPerp':
            return 'Binance';
        case 'BybitPerp':
            return 'Bybit';
        default:
            return venue.endsWith('Perp') ? venue.slice(0, -4) : venue;
    }
}

export interface PerpsFundingHistoryEntry {
    fundingRate: string;
    time: number;
}

export interface PerpsFundingHistorySummary {
    /** One point per settlement, oldest first, ready for a line chart. */
    records: Array<{ date: number; value: number }>;
    /** The mean hourly rate over the window. */
    averageRate?: string;
    /** How many of the settlements longs paid. */
    longsPaidCount: number;
}

export function summarizePerpsFundingHistory(
    history: PerpsFundingHistoryEntry[] | undefined,
): PerpsFundingHistorySummary {
    const records = (history ?? [])
        .map((entry) => ({ date: entry.time, value: Number(entry.fundingRate) }))
        .filter((record) => Number.isFinite(record.date) && Number.isFinite(record.value))
        .toSorted((first, second) => first.date - second.date);
    if (!records.length) return { records, longsPaidCount: 0 };
    const total = records.reduce((sum, record) => sum.plus(record.value), new BigNumber(0));
    return {
        records,
        averageRate: total.dividedBy(records.length).toFixed(),
        longsPaidCount: records.filter((record) => record.value > 0).length,
    };
}

export interface PerpsUserFundingEntry {
    time: number;
    /** The L1 hash Hyperliquid reports for the entry; part of its identity when pages overlap. */
    hash?: string;
    delta: { coin: string; usdc: string };
}

/**
 * What a trader's funding on `coin` came to: `usdc` is signed from the trader's side, so a
 * positive total was received and a negative one was paid.
 */
export function sumPerpsUserFunding(entries: PerpsUserFundingEntry[] | undefined, coin: string) {
    const payments = (entries ?? []).filter((entry) => entry.delta.coin === coin);
    const total = payments.reduce((sum, entry) => {
        const value = toFinite(entry.delta.usdc);
        return value ? sum.plus(value) : sum;
    }, new BigNumber(0));
    return { total: total.toFixed(), count: payments.length };
}

/**
 * The start time of the next `userFunding` page, or `undefined` when `page` was the last one.
 * Pages are in time order and capped at `PERPS_USER_FUNDING_PAGE_SIZE` entries. The next page
 * starts at the latest time of this one, not after it: Hyperliquid stamps every coin's payment of
 * an hour with the same time, so a page can end partway through an hour. The overlap is removed
 * by `collectPerpsUserFunding`.
 */
export function getNextPerpsUserFundingStart(page: PerpsUserFundingEntry[]) {
    if (page.length < PERPS_USER_FUNDING_PAGE_SIZE) return undefined;
    const last = page.reduce((latest, entry) => Math.max(latest, entry.time), 0);
    return last > 0 ? last : undefined;
}

function toPerpsUserFundingKey(entry: PerpsUserFundingEntry) {
    return `${entry.time}:${entry.delta.coin}:${entry.hash ?? ''}`;
}

/**
 * Every `userFunding` entry from `startTime` on, read page by page (at most `maxPages`) and
 * deduped where consecutive pages overlap. `complete` is false when the page cap was hit or a
 * full page could not move the start time forward, so the total is only a lower bound.
 */
export async function collectPerpsUserFunding<T extends PerpsUserFundingEntry>(
    fetchPage: (startTime: number) => Promise<T[]>,
    startTime: number,
    maxPages: number,
): Promise<{ entries: T[]; complete: boolean }> {
    const entries = new Map<string, T>();
    let start = startTime;
    for (let page = 0; page < maxPages; page += 1) {
        const result = await fetchPage(start);
        for (const entry of result) {
            const key = toPerpsUserFundingKey(entry);
            if (!entries.has(key)) entries.set(key, entry);
        }

        const next = getNextPerpsUserFundingStart(result);
        if (next === undefined) return { entries: [...entries.values()], complete: true };
        // A full page inside a single millisecond: the next request would return the same page.
        if (next <= start) break;
        start = next;
    }

    return { entries: [...entries.values()], complete: false };
}
