import { BetsPriceTimeRange, PredictionPlatform } from '@dimensiondev/enums';
import type { PolymarketPriceHistory, PriceHistoryInterval } from '@dimensiondev/polymarket/types';
import { unreachable } from '@dimensiondev/utils/unreachable';
import dayjs from 'dayjs';
import { first } from 'lodash-es';

import { alignPriceHistories } from '#/helpers/prediction/alignPriceHistories.js';
import { getOpinionMarketPriceHistory } from '#/providers/firefly/prediction/getOpinionMarketPriceHistory.js';
import {
    getPriceHistory,
    POLYMARKET_PRICE_HISTORY_MAX_WINDOW_SEC,
} from '#/providers/prediction/polymarket/getPriceHistory.js';
import type { OpinionPriceHistory } from '#/providers/types/Firefly.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

interface Options {
    markets: BetsMarketDataForUI[];
    timeRange: BetsPriceTimeRange;
    outcomeId: string;
    isSingleMarket?: boolean;
    endTime?: number;
    signal?: AbortSignal;
}

function formatOpinionTimeRange(timeRange: BetsPriceTimeRange) {
    switch (timeRange) {
        case BetsPriceTimeRange.OneDay:
            return { period: '5min', size: 288 };
        case BetsPriceTimeRange.OneWeek:
            return { period: '15min', size: 672 };
        case BetsPriceTimeRange.OneMonth:
            return { period: '1hour', size: 720 };
        case BetsPriceTimeRange.All:
            return { period: '1hour', size: 2000 };
        case BetsPriceTimeRange.OneHour:
        case BetsPriceTimeRange.SixHours:
            return { period: '', size: 0 };
        default:
            unreachable(timeRange);
    }
}

// `getPriceHistory` fetches a window longer than the Data API limit as several
// slices, so the full-history view asks for the `max` preset instead: one request
// whatever the age of the market.
export function formatPolymarketTimeRange(
    timeRange: BetsPriceTimeRange,
    createSec: number,
    endSec: number,
): {
    startTs?: number;
    endTs?: number;
    interval?: PriceHistoryInterval;
    fidelity?: number;
} {
    switch (timeRange) {
        case BetsPriceTimeRange.OneHour:
            return { startTs: Math.max(createSec, endSec - 3600), endTs: endSec, fidelity: 1 };
        case BetsPriceTimeRange.SixHours:
            return { startTs: Math.max(createSec, endSec - 21600), endTs: endSec, fidelity: 1 };
        case BetsPriceTimeRange.OneDay:
            return { startTs: Math.max(createSec, endSec - 86400), endTs: endSec, fidelity: 5 };
        case BetsPriceTimeRange.OneWeek:
            return { startTs: Math.max(createSec, endSec - 604800), endTs: endSec, fidelity: 30 };
        case BetsPriceTimeRange.OneMonth:
            return { startTs: Math.max(createSec, endSec - 2592000), endTs: endSec, fidelity: 180 };
        case BetsPriceTimeRange.All: {
            // Full history from market creation, in 720-min buckets like Polymarket's
            // MAX view. A young market, or one whose createTime is unknown, gets a
            // single trailing window at a finer resolution instead.
            const startTs = createSec > 0 ? createSec : endSec - POLYMARKET_PRICE_HISTORY_MAX_WINDOW_SEC;
            return startTs < endSec - POLYMARKET_PRICE_HISTORY_MAX_WINDOW_SEC
                ? { interval: 'max', fidelity: 720 }
                : { startTs, endTs: endSec, fidelity: 60 };
        }
        default:
            return { startTs: Math.max(createSec, endSec - 86400), endTs: endSec, fidelity: 5 };
    }
}

function formatOpinionPricesData(questions: OpinionPriceHistory[], outcomeId: string) {
    return alignPriceHistories(
        questions.flatMap((question) => {
            if (question.symbols.length !== 2) return [];
            return [
                {
                    id: question.question_id,
                    history: question.symbols[outcomeId === 'yes' ? 0 : 1].data.map((point) => ({
                        time: point.id,
                        price: Number(point.open || '0'),
                    })),
                },
            ];
        }),
    );
}
function formatPolymarketPricesData(
    data: Array<{
        market: BetsMarketDataForUI;
        history: PolymarketPriceHistory[];
    }>,
) {
    return alignPriceHistories(
        data.map(({ market, history }) => ({
            id: market.questionId,
            history: history.map((point) => ({ time: point.t, price: point.p })),
        })),
    );
}

export async function getBetsMarketPriceHistory(
    platform: PredictionPlatform,
    { markets, timeRange, outcomeId, isSingleMarket, endTime, signal }: Options,
) {
    switch (platform) {
        case PredictionPlatform.Polymarket: {
            const result = await Promise.all(
                markets.map(async (market) => {
                    const clobId = isSingleMarket
                        ? outcomeId || first(market.outcomes)?.id
                        : first(market.outcomes)?.id;
                    if (!clobId) return null;

                    const now = Math.floor(Date.now() / 1000);
                    const createSec = Math.floor((market.createTime ?? 0) / 1000);
                    const endSec =
                        market.closedTime && market.closedTime < Date.now()
                            ? Math.floor(market.closedTime / 1000)
                            : now;

                    return getPriceHistory({
                        market: clobId,
                        signal,
                        ...formatPolymarketTimeRange(timeRange, createSec, endSec),
                    });
                }),
            );
            return formatPolymarketPricesData(
                markets.map((market, index) => ({
                    market,
                    history: result[index]?.history || [],
                })),
            );
        }
        case PredictionPlatform.Opinion: {
            const createTime = dayjs(Math.min(...markets.map((m) => m.createTime))).unix();
            const { period, size } = formatOpinionTimeRange(timeRange);
            const endTime = dayjs().unix();
            const startTime =
                timeRange === BetsPriceTimeRange.All
                    ? createTime
                    : endTime - createTime < 24 * 3600
                      ? createTime
                      : endTime - 24 * 3600;
            const res = await getOpinionMarketPriceHistory({
                period,
                start_time: startTime,
                end_time: endTime,
                size,
                signal,
                question_ids: markets.map((m) => m.questionId),
            });
            return formatOpinionPricesData(res, outcomeId);
        }
        default:
            unreachable(platform);
    }
}
