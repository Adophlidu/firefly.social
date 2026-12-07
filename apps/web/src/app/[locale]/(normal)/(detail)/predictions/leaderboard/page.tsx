'use client';

import { PolymarketRankOrder, PolymarketRankPeriod } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { Suspense, useState } from 'react';

import { PredictionLeaderboardContent } from '#/components/Prediction/PredictionLeaderboardContent.js';
import { PredictionLeaderboardFilters } from '#/components/Prediction/PredictionLeaderboardFilters.js';

export default function BetsLeaderboardPage() {
    const [period, setPeriod] = useState<PolymarketRankPeriod>(PolymarketRankPeriod.All);
    const [order, setOrder] = useState<PolymarketRankOrder>(PolymarketRankOrder.Pnl);

    return (
        <div className="flex flex-col">
            <div className="sticky top-[60px] z-20 bg-primaryBottom px-3 pb-2 pt-3">
                <PredictionLeaderboardFilters
                    period={period}
                    order={order}
                    onPeriodChange={setPeriod}
                    onOrderChange={setOrder}
                />
            </div>
            <Suspense fallback={<Loading />}>
                <PredictionLeaderboardContent period={period} order={order} />
            </Suspense>
        </div>
    );
}
