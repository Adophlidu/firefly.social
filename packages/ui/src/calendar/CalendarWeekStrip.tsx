'use client';

import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { eachDayOfInterval, endOfWeek, format, isSameDay, isToday, startOfWeek } from 'date-fns';
import { memo, useMemo, useRef } from 'react';

import { ClickableButton } from '#/ClickableButton.js';
import { DatePicker, type DatePickerProps } from '#/DatePicker.js';

export type CalendarWeekStripProps = DatePickerProps;

/**
 * The Calendar card's date row: a month label with a calendar button that opens
 * the full-month {@link DatePicker} popover, over the week around `date` as
 * weekday/day columns (only days in `allowedDates` are selectable). Fully
 * props-driven — `allowedDates` gates both the strip and the popover.
 */
export const CalendarWeekStrip = memo(function CalendarWeekStrip(props: CalendarWeekStripProps) {
    const { date, onChange, open, onToggle, allowedDates } = props;

    const days = useMemo(() => eachDayOfInterval({ start: startOfWeek(date), end: endOfWeek(date) }), [date]);
    const weekdays = [t`Sun`, t`Mon`, t`Tue`, t`Wed`, t`Thu`, t`Fri`, t`Sat`];

    const clickAwayListenerRef = useRef<HTMLDivElement>(null);
    useOnClickOutside(clickAwayListenerRef, () => onToggle(false));

    return (
        <div className="relative flex flex-col gap-2 px-3 py-3">
            <div className="flex items-center justify-between pl-1">
                <p className="text-main text-[13px] font-bold leading-[18px]">{format(date, 'MMMM yyyy')}</p>
                <div ref={clickAwayListenerRef} className="flex items-center">
                    <ClickableButton
                        className={cn('text-main hover:bg-bg flex size-7 items-center justify-center rounded-full', {
                            'bg-bg': open,
                        })}
                        onClick={() => onToggle(!open)}
                    >
                        <CalendarIcon width={16} height={16} />
                    </ClickableButton>
                    <DatePicker {...props} className="right-3 top-11" />
                </div>
            </div>
            <div className="grid grid-cols-7">
                {days.map((day, index) => {
                    const allowed = allowedDates.includes(day.toLocaleDateString());
                    // an unavailable day never renders as selected, even when the
                    // stored date falls on it (e.g. no available dates at all)
                    const selected = allowed && isSameDay(date, day);
                    return (
                        <button
                            type="button"
                            key={day.toString()}
                            disabled={!allowed}
                            className="group flex flex-col items-center gap-1 outline-none disabled:cursor-not-allowed"
                            onClick={() => onChange(day)}
                        >
                            <span className="text-third text-[11px] leading-[14px]">{weekdays[index]}</span>
                            <span
                                className={cn(
                                    'text-main flex size-8 items-center justify-center rounded-full text-[13px] font-medium leading-none transition-colors',
                                    {
                                        'group-hover:bg-bg': allowed && !selected,
                                        'text-highlight font-bold': isToday(day) && !selected,
                                        'bg-fireflyBrand font-bold text-white': selected,
                                        'text-third opacity-50': !allowed,
                                    },
                                )}
                            >
                                {day.getDate()}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
});
