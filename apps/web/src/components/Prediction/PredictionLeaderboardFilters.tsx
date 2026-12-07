'use client';

import { PolymarketRankOrder, PolymarketRankPeriod } from '@dimensiondev/enums';
import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

interface PredictionLeaderboardFiltersProps {
    period: PolymarketRankPeriod;
    order: PolymarketRankOrder;
    onPeriodChange: (period: PolymarketRankPeriod) => void;
    onOrderChange: (order: PolymarketRankOrder) => void;
}

export const PredictionLeaderboardFilters = memo<PredictionLeaderboardFiltersProps>(
    function PredictionLeaderboardFilters({ period, order, onPeriodChange, onOrderChange }) {
        const { t } = useLingui();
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
                <div role="group" aria-label={t`Sort by`} className="ml-auto flex items-center gap-3 md:gap-2">
                    {ORDERS.map((o) => {
                        const selected = order === o.value;
                        return (
                            <ClickableButton
                                key={o.value}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => onOrderChange(o.value)}
                                className={cn(
                                    'flex shrink-0 items-center justify-end gap-1 rounded py-1 text-xs capitalize leading-4 transition-colors hover:text-main',
                                    selected ? 'font-bold text-main' : 'font-medium text-second',
                                    o.width,
                                )}
                            >
                                {/* Faint rather than hidden when unselected: touch has no hover to reveal it. */}
                                <ArrowDownIcon className={cn('size-3 shrink-0', { 'opacity-40': !selected })} />
                                <span>{o.label}</span>
                            </ClickableButton>
                        );
                    })}
                </div>
            </div>
        );
    },
);
