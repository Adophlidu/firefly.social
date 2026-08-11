'use client';

import { BetsLeaderboardTab, PolymarketRankOrder, PolymarketRankPeriod } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { Suspense, useCallback, useState } from 'react';

import { PredictionLeaderboardContent } from '#/components/Prediction/PredictionLeaderboardContent.js';
import { PredictionLeaderboardFilters } from '#/components/Prediction/PredictionLeaderboardFilters.js';
import { useBetsLeaderboardStore } from '#/store/useBetsLeaderboardStore.js';

export default function BetsLeaderboardPage() {
    const tab = useBetsLeaderboardStore.use.tab();
    const setTab = useBetsLeaderboardStore.use.setTab();

    const [period, setPeriod] = useState<PolymarketRankPeriod>(PolymarketRankPeriod.All);
    const [order, setOrder] = useState<PolymarketRankOrder>(PolymarketRankOrder.Pnl);

    const handleTabChange = useCallback(
        (newTab: BetsLeaderboardTab) => {
            setTab(newTab);
            setPeriod(PolymarketRankPeriod.All);
            setOrder(PolymarketRankOrder.Pnl);
        },
        [setTab],
    );

    return (
        <div className="flex flex-col gap-4">
            <div className="border-b border-line bg-primaryBottom">
                <nav className="flex items-center gap-1.5 px-4">
                    <div className="flex flex-col">
                        <ClickableButton
                            onClick={() => handleTabChange(BetsLeaderboardTab.Global)}
                            className={classNames(
                                'flex h-[45px] items-center whitespace-nowrap px-3 font-extrabold transition-all hover:text-highlight',
                                tab === BetsLeaderboardTab.Global ? 'text-highlight' : 'text-third',
                            )}
                        >
                            <Trans>Global</Trans>
                        </ClickableButton>
                        {tab === BetsLeaderboardTab.Global ? (
                            <span className="h-1 w-full bg-highlight transition-all" />
                        ) : null}
                    </div>
                    <div className="flex flex-col">
                        <ClickableButton
                            onClick={() => handleTabChange(BetsLeaderboardTab.Following)}
                            className={classNames(
                                'flex h-[45px] items-center whitespace-nowrap px-3 font-extrabold transition-all hover:text-highlight',
                                tab === BetsLeaderboardTab.Following ? 'text-highlight' : 'text-third',
                            )}
                        >
                            <Trans>Following</Trans>
                        </ClickableButton>
                        {tab === BetsLeaderboardTab.Following ? (
                            <span className="h-1 w-full bg-highlight transition-all" />
                        ) : null}
                    </div>
                </nav>
            </div>
            <div className="flex flex-col gap-4 p-3">
                <PredictionLeaderboardFilters
                    period={period}
                    order={order}
                    onPeriodChange={setPeriod}
                    onOrderChange={setOrder}
                    isGlobal={tab === BetsLeaderboardTab.Global}
                />
                <Suspense fallback={<Loading />}>
                    <PredictionLeaderboardContent tab={tab} period={period} order={order} />
                </Suspense>
            </div>
        </div>
    );
}
