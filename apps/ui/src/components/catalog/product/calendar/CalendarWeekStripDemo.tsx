'use client';

import { CalendarWeekStrip } from '@dimensiondev/ui/calendar/CalendarWeekStrip';
import { memo, useState } from 'react';

import { MOCK_ALLOWED_DATES } from '#/components/catalog/product/calendar/calendarMockData.js';

export const CalendarWeekStripDemo = memo(function CalendarWeekStripDemo() {
    const [open, setOpen] = useState(false);
    const [date, setDate] = useState(() => new Date());

    return (
        <div className="w-full max-w-md rounded-xl border border-secondaryLine">
            <CalendarWeekStrip
                open={open}
                onToggle={setOpen}
                date={date}
                allowedDates={MOCK_ALLOWED_DATES}
                highlightAllowedOnly
                onChange={setDate}
                onMonthChange={() => {}}
            />
        </div>
    );
});
