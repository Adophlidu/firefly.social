'use client';

import { PolymarketRankOrder, PolymarketRankPeriod } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

interface PredictionLeaderboardFiltersProps {
    period: PolymarketRankPeriod;
    order: PolymarketRankOrder;
    onPeriodChange: (period: PolymarketRankPeriod) => void;
    onOrderChange: (order: PolymarketRankOrder) => void;
}

export const PredictionLeaderboardFilters = memo<PredictionLeaderboardFiltersProps>(
    function PredictionLeaderboardFilters({ period, order, onPeriodChange, onOrderChange }) {
        const PERIODS = useMemo(
            () => [
                { value: PolymarketRankPeriod.OneDay, label: <Trans>Today</Trans> },
                { value: PolymarketRankPeriod.OneWeek, label: <Trans>Week</Trans> },
                { value: PolymarketRankPeriod.OneMonth, label: <Trans>Month</Trans> },
                { value: PolymarketRankPeriod.All, label: <Trans>All</Trans> },
            ],
            [],
        );

        const ORDERS = useMemo(
            () => [
                { value: PolymarketRankOrder.Pnl, label: <Trans>Profit/Loss</Trans>, width: 'md:w-[120px]' },
                { value: PolymarketRankOrder.Volume, label: <Trans>Volume</Trans>, width: 'md:w-[100px]' },
            ],
            [],
        );

        return (
            // Wraps on phones: the sort buttons only line up with the metric columns from md up.
            <div className="flex flex-wrap items-center gap-2">
                <Tabs<PolymarketRankPeriod> value={period} variant="subtle" onChange={onPeriodChange}>
                    {PERIODS.map((p) => (
                        <Tab key={p.value} value={p.value}>
                            {p.label}
                        </Tab>
                    ))}
                </Tabs>
                <div className="ml-auto flex items-center gap-3 md:gap-2">
                    {ORDERS.map((o) => (
                        <ClickableButton
                            key={o.value}
                            onClick={() => onOrderChange(o.value)}
                            className={cn(
                                'group flex shrink-0 items-center justify-end gap-1 px-0 py-1 text-xs font-semibold capitalize leading-4 text-second transition-colors',
                                o.width,
                            )}
                        >
                            <span
                                className={cn(
                                    'overflow-hidden text-xs transition-opacity duration-200 group-hover:opacity-100',
                                    order === o.value ? 'opacity-100' : 'opacity-0',
                                )}
                            >
                                ▼
                            </span>
                            <span>{o.label}</span>
                        </ClickableButton>
                    ))}
                </div>
            </div>
        );
    },
);
