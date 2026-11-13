'use client';

import { BetsPriceTimeRange, PredictionPlatform } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { capturePolymarketEventChartChange } from '#/providers/telemetry/capturePolymarketEvent.js';

interface TimeRangeSettingsProps {
    platform: PredictionPlatform;
    timeRange: BetsPriceTimeRange;
    onTimeRangeChange: (timeRange: BetsPriceTimeRange) => void;
    className?: string;
    eventSlug?: string;
}

function TimeRangeLabel({ timeRange }: { timeRange: BetsPriceTimeRange }) {
    switch (timeRange) {
        case BetsPriceTimeRange.OneHour:
            return <Trans>1H</Trans>;
        case BetsPriceTimeRange.SixHours:
            return <Trans>6H</Trans>;
        case BetsPriceTimeRange.OneDay:
            return <Trans>1D</Trans>;
        case BetsPriceTimeRange.OneWeek:
            return <Trans>1W</Trans>;
        case BetsPriceTimeRange.OneMonth:
            return <Trans>1M</Trans>;
        case BetsPriceTimeRange.All:
            return <Trans>ALL</Trans>;
        default:
            safeUnreachable(timeRange);
            return null;
    }
}

export const TimeRangeSettings = memo<TimeRangeSettingsProps>(function TimeRangeSettings({
    platform,
    timeRange,
    onTimeRangeChange,
    className,
    eventSlug,
}) {
    const timeRanges = useMemo(
        () =>
            platform === PredictionPlatform.Polymarket
                ? [
                      BetsPriceTimeRange.OneHour,
                      BetsPriceTimeRange.SixHours,
                      BetsPriceTimeRange.OneDay,
                      BetsPriceTimeRange.OneWeek,
                      BetsPriceTimeRange.OneMonth,
                      BetsPriceTimeRange.All,
                  ]
                : [
                      BetsPriceTimeRange.OneDay,
                      BetsPriceTimeRange.OneWeek,
                      BetsPriceTimeRange.OneMonth,
                      BetsPriceTimeRange.All,
                  ],
        [platform],
    );

    return (
        <div className={cn('flex min-w-0 flex-1 flex-wrap items-center gap-1 max-md:gap-2', className)}>
            {timeRanges.map((range) => (
                <ClickableButton
                    key={range}
                    className={cn(
                        'h-[18px] rounded px-1.5 text-xs !leading-[18px] hover:text-highlight',
                        // phones: 28px pills with a 44px touch target; 18px was too small to hit (#11829 L17)
                        "max-md:relative max-md:h-7 max-md:px-2.5 max-md:!leading-7 max-md:after:absolute max-md:after:-inset-y-2 max-md:after:inset-x-0 max-md:after:content-['']",
                        range === timeRange
                            ? 'bg-highlight/20 font-semibold text-highlight'
                            : 'bg-transparent text-main',
                    )}
                    onClick={() => {
                        if (range === timeRange) return;
                        if (eventSlug) capturePolymarketEventChartChange(eventSlug, 'time');
                        onTimeRangeChange(range);
                    }}
                >
                    <TimeRangeLabel timeRange={range} />
                </ClickableButton>
            ))}
        </div>
    );
});
