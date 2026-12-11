import { BetsPriceTimeRange, PredictionPlatform } from '@dimensiondev/enums';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getOpinionMarketPriceHistory } from '#/providers/firefly/prediction/getOpinionMarketPriceHistory.js';
import { getBetsMarketPriceHistory } from '#/providers/prediction/getBetsMarketPriceHistory.js';
import { getPriceHistory } from '#/providers/prediction/polymarket/getPriceHistory.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

vi.mock('#/providers/prediction/polymarket/getPriceHistory.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/prediction/polymarket/getPriceHistory.js')>()),
    getPriceHistory: vi.fn(),
}));
vi.mock('#/providers/firefly/prediction/getOpinionMarketPriceHistory.js', () => ({
    getOpinionMarketPriceHistory: vi.fn(),
}));

function market(id: string, createTime: string): BetsMarketDataForUI {
    return {
        id,
        questionId: id,
        conditionId: id,
        title: id,
        volume: '0',
        isResolved: false,
        isClosed: false,
        createTime: Date.parse(createTime),
        outcomes: [{ id: `${id}-yes`, label: 'Yes', price: '0.5' }],
    };
}

const time = (date: string) => Date.parse(date) / 1000;

afterEach(() => {
    vi.resetAllMocks();
    vi.useRealTimers();
});

it('aligns Opinion histories for the shared time axis and preserves outcome selection', async () => {
    const candle = (id: number, open: string) => ({
        id,
        open,
        close: open,
        high: open,
        low: open,
        amount: '0',
        count: 0,
        vol: '0',
    });
    vi.mocked(getOpinionMarketPriceHistory).mockResolvedValue([
        {
            question_id: 'a',
            symbols: [
                { symbol_type: 0, data: [candle(20, '0.8')] },
                { symbol_type: 1, data: [candle(20, '0.2')] },
            ],
        },
        {
            question_id: 'b',
            symbols: [
                { symbol_type: 0, data: [] },
                { symbol_type: 1, data: [candle(30, '0.7'), candle(10, '0.6')] },
            ],
        },
    ]);

    expect(
        await getBetsMarketPriceHistory(PredictionPlatform.Opinion, {
            markets: [market('a', '2026-09-01T00:00:00Z'), market('b', '2026-09-01T00:00:00Z')],
            timeRange: BetsPriceTimeRange.All,
            outcomeId: 'no',
        }),
    ).toEqual([
        { time: 10, b: 0.6 },
        { time: 20, a: 0.2, b: 0.6 },
        { time: 30, a: 0.2, b: 0.7 },
    ]);
});

describe('Polymarket event price history', () => {
    it('aligns markets with different start dates and sampling intervals by time', async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-09-09T02:00:00Z'));
        const september = market('september', '2026-09-02T09:47:26Z');
        const december = market('december', '2025-12-12T18:29:58Z');
        const januaryTime = time('2026-01-22T12:00:00Z');
        const mayTime = time('2026-05-02T12:00:00Z');
        const septemberTime = time('2026-09-05T21:00:00Z');
        const latestTime = time('2026-09-09T02:00:00Z');
        vi.mocked(getPriceHistory).mockImplementation(async ({ market: token }) => ({
            history:
                token === 'september-yes'
                    ? [
                          { t: septemberTime, p: 0.06 },
                          { t: latestTime, p: 0.145 },
                      ]
                    : [
                          { t: januaryTime, p: 0.715 },
                          { t: mayTime, p: 0.825 },
                          { t: septemberTime - 3600, p: 0.96 },
                          { t: latestTime, p: 0.98 },
                      ],
        }));

        const result = await getBetsMarketPriceHistory(PredictionPlatform.Polymarket, {
            markets: [september, december],
            timeRange: BetsPriceTimeRange.All,
            outcomeId: '',
        });

        expect(result).toEqual([
            { time: januaryTime, december: 0.715 },
            { time: mayTime, december: 0.825 },
            { time: septemberTime - 3600, december: 0.96 },
            { time: septemberTime, september: 0.06, december: 0.96 },
            { time: latestTime, september: 0.145, december: 0.98 },
        ]);
        expect(getPriceHistory).toHaveBeenCalledWith(
            expect.objectContaining({ market: 'september-yes', fidelity: 60 }),
        );
        expect(getPriceHistory).toHaveBeenCalledWith(
            expect.objectContaining({ market: 'december-yes', interval: 'max', fidelity: 720 }),
        );

        const reordered = await getBetsMarketPriceHistory(PredictionPlatform.Polymarket, {
            markets: [december, september],
            timeRange: BetsPriceTimeRange.All,
            outcomeId: '',
        });
        expect(reordered).toEqual(result);
    });

    it('keeps zero prices and extends shorter histories to the common right edge', async () => {
        vi.mocked(getPriceHistory)
            .mockResolvedValueOnce({
                history: [
                    { t: 10, p: 0.4 },
                    { t: 20, p: 0 },
                ],
            })
            .mockResolvedValueOnce({
                history: [
                    { t: 15, p: 0.5 },
                    { t: 30, p: 0.8 },
                ],
            })
            .mockResolvedValueOnce({ history: [] });

        const result = await getBetsMarketPriceHistory(PredictionPlatform.Polymarket, {
            markets: ['a', 'b', 'empty'].map((id) => market(id, '2026-09-01T00:00:00Z')),
            timeRange: BetsPriceTimeRange.All,
            outcomeId: '',
        });

        expect(result).toEqual([
            { time: 10, a: 0.4 },
            { time: 15, a: 0.4, b: 0.5 },
            { time: 20, a: 0, b: 0.5 },
            { time: 30, a: 0, b: 0.8 },
        ]);
    });

    it('uses the selected outcome and the chart question key for a single market', async () => {
        const single = { ...market('market', '2026-09-01T00:00:00Z'), questionId: 'question' };
        vi.mocked(getPriceHistory).mockResolvedValue({ history: [{ t: 10, p: 0.25 }] });

        const result = await getBetsMarketPriceHistory(PredictionPlatform.Polymarket, {
            markets: [single],
            timeRange: BetsPriceTimeRange.OneHour,
            isSingleMarket: true,
            outcomeId: 'no-token',
        });

        expect(getPriceHistory).toHaveBeenCalledWith(expect.objectContaining({ market: 'no-token' }));
        expect(result).toEqual([{ time: 10, question: 0.25 }]);
    });
});
