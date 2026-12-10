import { describe, expect, test, vi } from 'vitest';

import {
    collectPerpsUserFunding,
    getNextPerpsUserFundingStart,
    getPerpsFundingPayer,
    PERPS_USER_FUNDING_PAGE_SIZE,
    type PerpsPredictedFundingsResponse,
    pickPerpsPredictedFundings,
    summarizePerpsFundingHistory,
    sumPerpsUserFunding,
    toHourlyPerpsFundingRate,
    toPerpsFundingApr,
    toPerpsFundingVenueName,
} from '#/helpers/perps/perpsFunding.js';

describe('getPerpsFundingPayer', () => {
    test('a positive rate means longs pay shorts', () => {
        expect(getPerpsFundingPayer('0.0000125')).toBe('longs');
    });

    test('a negative rate means shorts pay longs', () => {
        expect(getPerpsFundingPayer('-0.00002')).toBe('shorts');
    });

    test('zero pays nobody; a missing rate is unknown', () => {
        expect(getPerpsFundingPayer('0')).toBe('none');
        expect(getPerpsFundingPayer(undefined)).toBeUndefined();
        expect(getPerpsFundingPayer('abc')).toBeUndefined();
    });
});

describe('toPerpsFundingApr', () => {
    test('annualises an hourly rate over 8760 hours without compounding', () => {
        expect(toPerpsFundingApr('0.0000125')?.toNumber()).toBeCloseTo(0.1095, 10);
        expect(toPerpsFundingApr('-0.0001')?.toNumber()).toBeCloseTo(-0.876, 10);
    });

    test('returns undefined for a missing rate', () => {
        expect(toPerpsFundingApr(undefined)).toBeUndefined();
        expect(toPerpsFundingApr('')).toBeUndefined();
    });
});

describe('toHourlyPerpsFundingRate', () => {
    test('divides an interval rate by its hours', () => {
        expect(toHourlyPerpsFundingRate('0.0004', 4)?.toFixed()).toBe('0.0001');
        expect(toHourlyPerpsFundingRate('0.0004', 0)).toBeUndefined();
    });
});

const PREDICTED: PerpsPredictedFundingsResponse = [
    [
        'BTC',
        [
            ['BinPerp', { fundingRate: '0.0001', nextFundingTime: 2, fundingIntervalHours: 8 }],
            ['HlPerp', { fundingRate: '0.0000125', nextFundingTime: 1, fundingIntervalHours: 1 }],
            ['BybitPerp', null],
        ],
    ],
    ['ETH', [['HlPerp', { fundingRate: '-0.00001', nextFundingTime: 1 }]]],
];

describe('pickPerpsPredictedFundings', () => {
    test('puts Hyperliquid first, normalises other venues to an hourly rate and drops empty venues', () => {
        const result = pickPerpsPredictedFundings(PREDICTED, 'BTC');
        expect(result.map(({ venue }) => venue)).toEqual(['HlPerp', 'BinPerp']);
        expect(result[0]).toMatchObject({ isHyperliquid: true, hourlyRate: '0.0000125', intervalHours: 1 });
        expect(result[1]).toMatchObject({ isHyperliquid: false, rate: '0.0001', hourlyRate: '0.0000125' });
    });

    test('assumes Hyperliquid settles hourly when the interval is missing', () => {
        expect(pickPerpsPredictedFundings(PREDICTED, 'ETH')[0]).toMatchObject({ intervalHours: 1 });
    });

    test('returns nothing for markets the response does not have (HIP-3)', () => {
        expect(pickPerpsPredictedFundings(PREDICTED, 'xyz:NVDA')).toEqual([]);
        expect(pickPerpsPredictedFundings(undefined, 'BTC')).toEqual([]);
    });
});

describe('toPerpsFundingVenueName', () => {
    test('names known venues and trims the Perp suffix of others', () => {
        expect(toPerpsFundingVenueName('HlPerp')).toBe('Hyperliquid');
        expect(toPerpsFundingVenueName('BinPerp')).toBe('Binance');
        expect(toPerpsFundingVenueName('BybitPerp')).toBe('Bybit');
        expect(toPerpsFundingVenueName('OkxPerp')).toBe('Okx');
    });
});

describe('summarizePerpsFundingHistory', () => {
    test('orders records, averages the rate and counts the hours longs paid', () => {
        const summary = summarizePerpsFundingHistory([
            { time: 3, fundingRate: '-0.00001' },
            { time: 1, fundingRate: '0.00003' },
            { time: 2, fundingRate: '0.00001' },
            { time: 4, fundingRate: 'NaN' },
        ]);
        expect(summary.records).toEqual([
            { date: 1, value: 0.00003 },
            { date: 2, value: 0.00001 },
            { date: 3, value: -0.00001 },
        ]);
        expect(Number(summary.averageRate)).toBeCloseTo(0.00001, 12);
        expect(summary.longsPaidCount).toBe(2);
    });

    test('an empty history has no average', () => {
        expect(summarizePerpsFundingHistory(undefined)).toEqual({ records: [], longsPaidCount: 0 });
    });
});

describe('sumPerpsUserFunding', () => {
    test('adds the signed payments of one coin only', () => {
        const entries = [
            { time: 1, delta: { coin: 'BTC', usdc: '-1.5' } },
            { time: 2, delta: { coin: 'BTC', usdc: '0.25' } },
            { time: 3, delta: { coin: 'ETH', usdc: '-9' } },
        ];
        expect(sumPerpsUserFunding(entries, 'BTC')).toEqual({ total: '-1.25', count: 2 });
        expect(sumPerpsUserFunding(entries, 'xyz:NVDA')).toEqual({ total: '0', count: 0 });
    });
});

describe('getNextPerpsUserFundingStart', () => {
    test('stops on a short page and restarts at the latest time of a full one', () => {
        expect(getNextPerpsUserFundingStart([{ time: 5, delta: { coin: 'BTC', usdc: '1' } }])).toBeUndefined();
        const full = Array.from({ length: PERPS_USER_FUNDING_PAGE_SIZE }, (_, index) => ({
            time: index + 10,
            delta: { coin: 'BTC', usdc: '1' },
        }));
        expect(getNextPerpsUserFundingStart(full)).toBe(PERPS_USER_FUNDING_PAGE_SIZE + 9);
    });
});

describe('collectPerpsUserFunding', () => {
    const HOUR = 60 * 60 * 1000;
    // Hourly payments on many coins, every coin of an hour stamped with the same time.
    function hourlyPayments(hours: number, coins: number) {
        return Array.from({ length: hours }, (_, hour) =>
            Array.from({ length: coins }, (_, coin) => ({
                time: (hour + 1) * HOUR,
                hash: '0x0',
                delta: { coin: `C${coin}`, usdc: '-1' },
            })),
        ).flat();
    }
    function server(all: ReturnType<typeof hourlyPayments>) {
        return vi.fn(async (startTime: number) =>
            all.filter((entry) => entry.time >= startTime).slice(0, PERPS_USER_FUNDING_PAGE_SIZE),
        );
    }

    test('keeps the rest of an hour a full page cut off, without counting the overlap twice', async () => {
        // 7 coins: the 500-entry page ends partway through hour 72.
        const all = hourlyPayments(100, 7);
        const fetchPage = server(all);
        const { entries, complete } = await collectPerpsUserFunding(fetchPage, 0, 3);
        expect(complete).toBe(true);
        expect(entries).toHaveLength(all.length);
        expect(fetchPage).toHaveBeenNthCalledWith(2, 72 * HOUR);
        expect(sumPerpsUserFunding(entries, 'C6')).toEqual({ total: '-100', count: 100 });
    });

    test('is incomplete when the page cap is hit', async () => {
        const all = hourlyPayments(200, 7);
        const { entries, complete } = await collectPerpsUserFunding(server(all), 0, 2);
        expect(complete).toBe(false);
        expect(entries.length).toBeLessThan(all.length);
    });

    test('is incomplete when a full page cannot move the start forward', async () => {
        const all = hourlyPayments(1, PERPS_USER_FUNDING_PAGE_SIZE + 1);
        const fetchPage = server(all);
        const { complete } = await collectPerpsUserFunding(fetchPage, HOUR, 5);
        expect(complete).toBe(false);
        expect(fetchPage).toHaveBeenCalledTimes(1);
    });
});
