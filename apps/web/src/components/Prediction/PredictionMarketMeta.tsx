'use client';

import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { capitalize } from 'lodash-es';
import { memo } from 'react';

import { Timer } from '#/components/RedPacket/Timer.js';
import { bedStead } from '#/fonts/bedStead/index.js';

export interface PredictionEndedOutcome {
    outcome: string;
    /** The first outcome (Yes / Up / home) won; colors the result green, else red. */
    isFirst: boolean;
}

interface PredictionMarketMetaProps {
    /** End time in ms; omitted, NaN or past hides the time. */
    endTime?: number;
    isNew?: boolean;
    recurrence?: string;
    /** A settled market shows its result here instead of the end time. */
    ended?: PredictionEndedOutcome | null;
}

/**
 * The line under a prediction market title: the end time (a countdown in the last day),
 * the series recurrence and the NEW tag, or the settled result once the market has ended.
 */
export const PredictionMarketMeta = memo(function PredictionMarketMeta({
    endTime,
    isNew,
    recurrence,
    ended,
}: PredictionMarketMetaProps) {
    const now = Date.now();
    // Open-ended events arrive with no end date (empty/missing endDate → NaN/0); hide the
    // time instead of rendering "Invalid Date". See FW-7857.
    const showTime = !ended && !!endTime && !Number.isNaN(endTime) && endTime > now;
    const hoursUntilEnd = showTime ? dayjs(endTime).diff(dayjs(now), 'hour', true) : 0;

    if (!ended && !showTime && !recurrence && !isNew) return null;

    return (
        <div className="flex min-w-0 items-center gap-3 text-xs leading-[14px] text-second">
            {ended ? (
                <span className="truncate font-medium">
                    <Trans>
                        Ended:{' '}
                        <span className={cn(ended.isFirst ? 'text-success' : 'text-danger')}>{ended.outcome}</span> won
                    </Trans>
                </span>
            ) : null}
            {showTime ? (
                hoursUntilEnd <= 24 ? (
                    <Timer
                        icon={<ClockIcon className="shrink-0 text-second" width={12} height={12} />}
                        endTime={endTime}
                        className="!bg-inherit !p-0 text-xs leading-[14px] text-second"
                    />
                ) : (
                    <span className="flex items-center gap-1">
                        <ClockIcon className="shrink-0" width={12} height={12} />
                        {dayjs(endTime).format('MMM D, YYYY')}
                    </span>
                )
            ) : null}
            {recurrence ? <span>{capitalize(recurrence)}</span> : null}
            {isNew ? (
                <span className="flex h-4 shrink-0 items-center rounded bg-[#ffedce] px-1.5">
                    <span className={cn(bedStead.className, 'text-xs font-bold leading-[14px] text-[#d98c09]')}>
                        <Trans>NEW</Trans>
                    </span>
                </span>
            ) : null}
        </div>
    );
});
