'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns';
import { range } from 'lodash-es';
import { useEffect, useState } from 'react';

export interface DatePickerProps {
    open: boolean;
    onToggle: (x: boolean) => void;
    date: Date;
    /** locale date string list */
    allowedDates: string[];
    /** render the selected-day highlight only when that day is in allowedDates */
    highlightAllowedOnly?: boolean;
    onChange: (date: Date) => void;
    onMonthChange: (date: Date) => void;
    className?: string;
}

export function DatePicker({
    date,
    onChange,
    open,
    onToggle,
    allowedDates,
    highlightAllowedOnly = false,
    onMonthChange,
    className,
}: DatePickerProps) {
    const [currentDate, setCurrentDate] = useState(date);

    // the selection can change while the picker is closed (e.g. per-tab dates), so re-open on
    // the month of the current selection and keep the parent's month window in sync with it
    useEffect(() => {
        if (!open) return;
        setCurrentDate(date);
        onMonthChange(date);
    }, [open, date, onMonthChange]);
    const monthStart = startOfMonth(currentDate);
    const startingDayOfWeek = monthStart.getDay();
    const daysInMonth = endOfMonth(currentDate).getDate();
    const daysInPrevMonth = endOfMonth(addMonths(currentDate, -1)).getDate();

    const handleDateClick = (date: Date) => {
        onChange(date);
        onToggle(false);
    };

    const handleMonthClick = (amount: number) => {
        const newDate = addMonths(currentDate, amount);
        setCurrentDate(newDate);
        onMonthChange(newDate);
    };

    if (!open) return null;

    const days = [t`Sun`, t`Mon`, t`Tue`, t`Wed`, t`Thu`, t`Fri`, t`Sat`];

    const table = (
        <table className="w-full table-fixed border-collapse">
            <thead>
                <tr className="text-third text-caption font-medium leading-[14px]">
                    {days.map((day) => (
                        <th key={day} className="pb-1 pt-2">
                            {day}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {range(6).map((weekIndex) => (
                    <tr key={weekIndex}>
                        {range(7).map((dayIndex) => {
                            const dayOfMonth = weekIndex * 7 + dayIndex - startingDayOfWeek + 1;
                            let currentDatePointer = new Date(
                                currentDate.getFullYear(),
                                currentDate.getMonth(),
                                dayOfMonth,
                            );

                            if (dayOfMonth <= 0) {
                                currentDatePointer = new Date(
                                    currentDate.getFullYear(),
                                    currentDate.getMonth() - 1,
                                    daysInPrevMonth + dayOfMonth,
                                );
                            } else if (dayOfMonth > daysInMonth) {
                                currentDatePointer = new Date(
                                    currentDate.getFullYear(),
                                    currentDate.getMonth() + 1,
                                    dayOfMonth - daysInMonth,
                                );
                            }
                            const localeDateString = currentDatePointer.toLocaleDateString();
                            const allowed = allowedDates.includes(localeDateString);
                            const selected =
                                (!highlightAllowedOnly || allowed) &&
                                date.toDateString() === currentDatePointer.toDateString();
                            const outsideMonth = currentDatePointer.getMonth() !== currentDate.getMonth();

                            return (
                                <td key={dayIndex} className="text-center">
                                    <ClickableButton
                                        className="group inline-flex border-none bg-none p-[3px] outline-none"
                                        type="submit"
                                        disabled={!allowed}
                                        onClick={() => handleDateClick(currentDatePointer)}
                                    >
                                        <span
                                            className={cn(
                                                'text-third text-small group-focus-visible:ring-highlight flex size-8 items-center justify-center rounded-full font-medium leading-none transition-colors group-focus-visible:ring-2',
                                                {
                                                    'text-main group-hover:bg-bg cursor-pointer': allowed && !selected,
                                                    'text-second': allowed && outsideMonth && !selected,
                                                    'bg-fireflyBrand font-bold text-white': selected,
                                                },
                                            )}
                                        >
                                            {currentDatePointer.getDate()}
                                        </span>
                                    </ClickableButton>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );

    return (
        <div
            className={cn(
                'border-line bg-bgModal shadow-popover absolute right-[15px] top-12 z-50 flex w-[320px] flex-col rounded-2xl border p-3',
                className,
            )}
        >
            <div className="flex items-center justify-between">
                <p className="text-main text-medium pl-1 font-bold">{format(currentDate, 'MMMM yyyy')}</p>
                <div className="text-main flex items-center gap-1">
                    <IconButton
                        icon={ChevronRightIcon}
                        label={t`Previous month`}
                        size="sm"
                        shape="circle"
                        iconProps={{ className: 'rotate-180' }}
                        onClick={() => handleMonthClick(-1)}
                    />
                    <IconButton
                        icon={ChevronRightIcon}
                        label={t`Next month`}
                        size="sm"
                        shape="circle"
                        onClick={() => handleMonthClick(1)}
                    />
                </div>
            </div>
            {table}
        </div>
    );
}
