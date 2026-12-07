'use client';

import { PolymarketRankOrder, PolymarketRankPeriod } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { Suspense, useDeferredValue } from 'react';

import { PredictionLeaderboardContent } from '#/components/Prediction/PredictionLeaderboardContent.js';
import { PredictionLeaderboardFilters } from '#/components/Prediction/PredictionLeaderboardFilters.js';
import { PredictionLeaderboardMyRank } from '#/components/Prediction/PredictionLeaderboardMyRank.js';
import { PredictionLeaderboardSkeleton } from '#/components/Prediction/PredictionLeaderboardSkeleton.js';

const periodParser = parseAsStringEnum<PolymarketRankPeriod>([
    PolymarketRankPeriod.OneDay,
    PolymarketRankPeriod.OneWeek,
    PolymarketRankPeriod.OneMonth,
    PolymarketRankPeriod.All,
]).withDefault(PolymarketRankPeriod.All);

const orderParser = parseAsStringEnum<PolymarketRankOrder>([
    PolymarketRankOrder.Pnl,
    PolymarketRankOrder.Volume,
]).withDefault(PolymarketRankOrder.Pnl);

export default function BetsLeaderboardPage() {
    const [period, setPeriod] = useQueryState('period', periodParser);
    const [order, setOrder] = useQueryState('order', orderParser);

    // The filters switch at once; the rows on screen stay, dimmed, until the next ranking has loaded.
    const listPeriod = useDeferredValue(period);
    const listOrder = useDeferredValue(order);
    const isSwitching = listPeriod !== period || listOrder !== order;

    // The filter bar is sticky, so a switch can happen mid-list; a new ranking starts from its top.
    const onPeriodChange = (value: PolymarketRankPeriod) => {
        void setPeriod(value);
        window.scrollTo({ top: 0 });
    };
    const onOrderChange = (value: PolymarketRankOrder) => {
        void setOrder(value);
        window.scrollTo({ top: 0 });
    };

    return (
        <div className="flex flex-col">
            <div className="sticky top-[60px] z-20 border-b border-line bg-primaryBottom px-3 pb-2 pt-3">
                <PredictionLeaderboardFilters
                    period={period}
                    order={order}
                    onPeriodChange={onPeriodChange}
                    onOrderChange={onOrderChange}
                />
            </div>
            <PredictionLeaderboardMyRank period={period} order={order} />
            <div aria-busy={isSwitching} className={cn('transition-opacity', { 'opacity-50 delay-150': isSwitching })}>
                <Suspense fallback={<PredictionLeaderboardSkeleton />}>
                    <PredictionLeaderboardContent period={listPeriod} order={listOrder} />
                </Suspense>
            </div>
        </div>
    );
}
