'use client';

import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { eachDayOfInterval, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfWeek } from 'date-fns';
import { memo, useEffect, useMemo, useRef } from 'react';

import { findAdjacentAllowedDate } from '#/calendar/findAdjacentAllowedDate.js';
import { DatePicker, type DatePickerProps } from '#/DatePicker.js';
import { IconButton } from '#/IconButton.js';

export type CalendarWeekStripProps = DatePickerProps;

// horizontal wheel distance that counts as one step, and the quiet gap that ends a gesture
const WHEEL_STEP_THRESHOLD = 40;
const WHEEL_GESTURE_GAP = 200;

/**
 * The Calendar card's date row: a month label with a calendar button that opens
 * the full-month {@link DatePicker} popover, over the week around `date` as
 * weekday/day columns (only days in `allowedDates` are selectable). Hovering the
 * row shows arrows, and a horizontal scroll steps, to the previous / next allowed
 * day. Fully props-driven — `allowedDates` gates the strip, the arrows and the popover.
 */
interface StepState {
    date: Date;
    onChange: (date: Date) => void;
    onMonthChange: (date: Date) => void;
}

function stepFrom({ date, onChange, onMonthChange }: StepState, target: Date | null) {
    if (!target) return;
    onChange(target);
    // keep the allowed-dates window on the month being stepped into
    if (!isSameMonth(target, date)) onMonthChange(target);
}

export const CalendarWeekStrip = memo(function CalendarWeekStrip(props: CalendarWeekStripProps) {
    const { date, onChange, onMonthChange, open, onToggle, allowedDates } = props;

    const days = useMemo(() => eachDayOfInterval({ start: startOfWeek(date), end: endOfWeek(date) }), [date]);
    const weekdays = [t`Sun`, t`Mon`, t`Tue`, t`Wed`, t`Thu`, t`Fri`, t`Sat`];

    const prevDate = useMemo(() => findAdjacentAllowedDate(date, allowedDates, -1), [date, allowedDates]);
    const nextDate = useMemo(() => findAdjacentAllowedDate(date, allowedDates, 1), [date, allowedDates]);

    const clickAwayListenerRef = useRef<HTMLDivElement>(null);
    useOnClickOutside(clickAwayListenerRef, () => onToggle(false));

    // the latest step targets, read by the wheel listener without re-binding it
    const stepRef = useRef({ date, prevDate, nextDate, onChange, onMonthChange });
    stepRef.current = { date, prevDate, nextDate, onChange, onMonthChange };

    const rowRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const row = rowRef.current;
        if (!row) return;
        let delta = 0;
        let lockedUntil = 0;
        const onWheel = (event: WheelEvent) => {
            if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
            // keep the browser from treating the swipe as back / forward navigation
            event.preventDefault();
            // one step per gesture: trackpad momentum keeps the lock alive until it settles
            if (event.timeStamp < lockedUntil) {
                lockedUntil = event.timeStamp + WHEEL_GESTURE_GAP;
                return;
            }
            delta += event.deltaX;
            if (Math.abs(delta) < WHEEL_STEP_THRESHOLD) return;
            const { prevDate, nextDate } = stepRef.current;
            stepFrom(stepRef.current, delta > 0 ? nextDate : prevDate);
            delta = 0;
            lockedUntil = event.timeStamp + WHEEL_GESTURE_GAP;
        };
        row.addEventListener('wheel', onWheel, { passive: false });
        return () => row.removeEventListener('wheel', onWheel);
    }, []);

    // arrows live in gutters beside the day grid so they never cover a date
    const arrowClassName =
        'text-second hover:text-main size-6 opacity-0 transition-opacity focus-visible:opacity-100 group-hover/strip:opacity-100';

    return (
        <div className="relative flex flex-col gap-2 px-1 py-3">
            <div className="flex items-center justify-between pl-3 pr-2">
                <p className="text-main text-small font-bold leading-[18px]">{format(date, 'MMMM yyyy')}</p>
                <div ref={clickAwayListenerRef} className="flex items-center">
                    <IconButton
                        icon={CalendarIcon}
                        label={open ? t`Collapse` : t`Expand`}
                        size="sm"
                        shape="circle"
                        className={cn('text-main', { 'bg-lightBg': open })}
                        onClick={() => onToggle(!open)}
                    />
                    <DatePicker {...props} className="right-3 top-11" />
                </div>
            </div>
            <div ref={rowRef} className="group/strip flex">
                <div className="flex w-6 shrink-0 justify-center pt-[22px]">
                    {prevDate ? (
                        <IconButton
                            icon={ChevronRightIcon}
                            label={t`Previous date`}
                            size="sm"
                            shape="circle"
                            className={arrowClassName}
                            iconProps={{ className: 'rotate-180' }}
                            onClick={() => stepFrom(props, prevDate)}
                        />
                    ) : null}
                </div>
                <div className="grid flex-1 grid-cols-7">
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
                                <span className="text-third text-caption leading-[14px]">{weekdays[index]}</span>
                                <span
                                    className={cn(
                                        'text-main text-small group-focus-visible:ring-highlight flex size-8 items-center justify-center rounded-full font-medium leading-none transition-colors group-focus-visible:ring-2',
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
                <div className="flex w-6 shrink-0 justify-center pt-[22px]">
                    {nextDate ? (
                        <IconButton
                            icon={ChevronRightIcon}
                            label={t`Next date`}
                            size="sm"
                            shape="circle"
                            className={arrowClassName}
                            onClick={() => stepFrom(props, nextDate)}
                        />
                    ) : null}
                </div>
            </div>
        </div>
    );
});
