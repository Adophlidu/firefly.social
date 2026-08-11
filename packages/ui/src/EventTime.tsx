'use client';

import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import type { ReactNode } from 'react';

dayjs.extend(utc);
dayjs.extend(timezone);

export interface EventTimeProps {
    event: { endDate?: string; slug?: string; id: string };
    onlyShowTime?: boolean;
    onlyShowDate?: boolean;
    /** Localized relative-day labels, e.g. `<Trans>Today</Trans>` / `<Trans>Yesterday</Trans>` / `<Trans>Tomorrow</Trans>`. */
    todayLabel: ReactNode;
    yesterdayLabel: ReactNode;
    tomorrowLabel: ReactNode;
}

export function EventTime({
    event,
    onlyShowTime,
    onlyShowDate,
    todayLabel,
    yesterdayLabel,
    tomorrowLabel,
}: EventTimeProps) {
    const { endDate, slug, id } = event;

    if (!endDate) return <span>{slug || id}</span>;

    const ET_ZONE = 'America/New_York';
    const d = dayjs(endDate).tz(ET_ZONE);
    const now = dayjs().tz(ET_ZONE);

    const timeStr = d.format('h:mm A');
    const yearStr = d.format(', YYYY');
    const isToday = d.isSame(now, 'day');
    const isCurrentYear = d.isSame(now, 'year');
    const dateStr = d.format('MMM D'); // e.g. "May 6"
    if (onlyShowDate)
        return (
            <span>
                {dateStr}
                {isCurrentYear ? '' : ` ${yearStr}`}
            </span>
        );
    if (onlyShowTime)
        return <span>{`${timeStr}${isToday ? '' : ` ${dateStr}`}${isCurrentYear ? '' : ` ${yearStr}`}`}</span>;

    let dayLabel: ReactNode;
    if (isToday) {
        dayLabel = todayLabel;
    } else if (d.isSame(now.subtract(1, 'day'), 'day')) {
        dayLabel = yesterdayLabel;
    } else if (d.isSame(now.add(1, 'day'), 'day')) {
        dayLabel = tomorrowLabel;
    } else {
        dayLabel = dateStr;
    }

    return (
        <>
            <span className="text-main">{timeStr} ET</span>
            <span className="text-second">
                · {dayLabel}
                {isCurrentYear ? '' : ` ${yearStr}`}
            </span>
        </>
    );
}
