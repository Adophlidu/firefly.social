'use client';

import { DatePicker } from '@dimensiondev/ui/DatePicker';
import { memo, useState } from 'react';

const ALLOWED_DATES = Array.from({ length: 10 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    return date.toLocaleDateString();
});

export const DatePickerDemo = memo(function DatePickerDemo() {
    const [open, setOpen] = useState(false);
    const [date, setDate] = useState(() => new Date());

    return (
        <div className="relative inline-block">
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(!open)}
            >
                {date.toLocaleDateString()}
            </button>
            <DatePicker
                open={open}
                onToggle={setOpen}
                date={date}
                allowedDates={ALLOWED_DATES}
                onChange={setDate}
                onMonthChange={() => {}}
            />
        </div>
    );
});
