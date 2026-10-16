'use client';

import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { eachDayOfInterval, endOfWeek, isSameDay, startOfWeek } from 'date-fns';
import { memo, useMemo, useRef } from 'react';

import { ClickableButton } from '#/ClickableButton.js';
import { DatePicker, type DatePickerProps } from '#/DatePicker.js';

export type CalendarWeekStripProps = DatePickerProps;

/**
 * The Calendar card's date row: the week around `date` as tappable day circles
 * (only days in `allowedDates` are selectable) plus a calendar button that opens
 * the full-month {@link DatePicker} popover. Fully props-driven — `allowedDates`
 * gates both the strip and the popover.
 */
export const CalendarWeekStrip = memo(function CalendarWeekStrip(props: CalendarWeekStripProps) {
    const { date, onChange, open, onToggle, allowedDates } = props;

    const days = useMemo(() => eachDayOfInterval({ start: startOfWeek(date), end: endOfWeek(date) }), [date]);

    const clickAwayListenerRef = useRef<HTMLDivElement>(null);
    useOnClickOutside(clickAwayListenerRef, () => onToggle(false));

    return (
        <div className="border-line relative flex items-center justify-between border-x p-3">
            {days.map((day) => {
                const localeDateString = day.toLocaleDateString();
                const allowed = allowedDates.includes(localeDateString);
                return (
                    <div
                        className={classNames(
                            'border-secondary text-secondary flex size-[28px] cursor-pointer items-center justify-center rounded-full border text-center text-sm',
                            {
                                // an unavailable day never renders as selected, even when the
                                // stored date falls on it (e.g. no available dates at all)
                                'bg-fireflyBrand !border-none text-white': isSameDay(date, day) && allowed,
                                'cursor-default': allowed,
                                '!cursor-not-allowed border-none opacity-50': !allowed,
                            },
                        )}
                        key={day.toString()}
                        onClick={() => {
                            if (!allowed) return;
                            onChange(day);
                        }}
                    >
                        <p>{day.getDate()}</p>
                    </div>
                );
            })}
            <div ref={clickAwayListenerRef} className="flex items-center justify-center">
                <ClickableButton onClick={() => onToggle(!open)}>
                    <CalendarIcon className="cursor-pointer" width={24} height={24} />
                </ClickableButton>
                <DatePicker {...props} />
            </div>
        </div>
    );
});
