'use client';

import { PolymarketRankOrder, PolymarketRankPeriod } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { compact } from 'lodash-es';
import { memo, useMemo } from 'react';

interface PredictionLeaderboardFiltersProps {
    period: PolymarketRankPeriod;
    order: PolymarketRankOrder;
    onPeriodChange: (period: PolymarketRankPeriod) => void;
    onOrderChange: (order: PolymarketRankOrder) => void;
    isGlobal: boolean;
}

export const PredictionLeaderboardFilters = memo<PredictionLeaderboardFiltersProps>(
    function PredictionLeaderboardFilters({ period, order, onPeriodChange, onOrderChange, isGlobal }) {
        const PERIODS = useMemo(
            () =>
                compact([
                    { value: PolymarketRankPeriod.OneDay, label: <Trans>Today</Trans> },
                    { value: PolymarketRankPeriod.OneWeek, label: <Trans>Week</Trans> },
                    { value: PolymarketRankPeriod.OneMonth, label: <Trans>Month</Trans> },
                    !isGlobal ? { value: PolymarketRankPeriod.OneYear, label: <Trans>Year</Trans> } : null,
                    { value: PolymarketRankPeriod.All, label: <Trans>All</Trans> },
                ]),
            [isGlobal],
        );

        const ORDERS = useMemo(
            () =>
                compact([
                    { value: PolymarketRankOrder.Pnl, label: <Trans>Profit/Loss</Trans>, width: 'md:w-[120px]' },
                    !isGlobal
                        ? { value: PolymarketRankOrder.PnlRate, label: <Trans>PnL%</Trans>, width: 'md:w-[80px]' }
                        : null,
                    { value: PolymarketRankOrder.Volume, label: <Trans>Volume</Trans>, width: 'md:w-[100px]' },
                ]),
            [isGlobal],
        );

        return (
            // Wraps on phones: the sort buttons only line up with the metric columns from md up.
            <div className="flex flex-wrap items-center gap-2">
                <div className="border-lightLine2 flex shrink-0 items-center gap-0 rounded-md border">
                    {PERIODS.map((p, index) => (
                        <ClickableButton
                            key={p.value}
                            onClick={() => onPeriodChange(p.value)}
                            className={cn('px-2 py-1.5 text-xs capitalize leading-4 transition-colors', {
                                'bg-lightBg py-[6px] font-semibold text-lightMain': period === p.value,
                                'font-medium text-second': period !== p.value,
                                'rounded-l-md': index === 0,
                                'rounded-r-md': index === PERIODS.length - 1,
                                'border-lightLine2 border-l': index > 0,
                            })}
                        >
                            {p.label}
                        </ClickableButton>
                    ))}
                </div>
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
