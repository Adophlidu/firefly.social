'use client';

import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { formatTimeSeparator } from '#/lib/timeSeparators.js';

interface TimeSeparatorProps {
    time: number;
    now: number;
}

/** Day label ("Friday 11:23 PM") above the first question asked on that day. */
export const TimeSeparator = memo(function TimeSeparator({ time, now }: TimeSeparatorProps) {
    const { i18n } = useLingui();
    const label = formatTimeSeparator(time, { locale: i18n.locale, now });
    return (
        <div role="separator" aria-label={`${label.day} ${label.time}`} className="flex justify-center py-4">
            <time dateTime={new Date(time).toISOString()} className="select-none text-sm text-second">
                <span className="font-medium">{label.day}</span> {label.time}
            </time>
        </div>
    );
});
