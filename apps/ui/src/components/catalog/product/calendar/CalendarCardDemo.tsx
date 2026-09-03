'use client';

import { CalendarCard } from '@dimensiondev/ui/calendar/CalendarCard';
import { CalendarEventItem } from '@dimensiondev/ui/calendar/CalendarEventItem';
import { CalendarNewsItem } from '@dimensiondev/ui/calendar/CalendarNewsItem';
import { memo, useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';
import {
    MOCK_ALLOWED_DATES,
    MOCK_EVENT,
    MOCK_EVENT_NO_HOST,
    MOCK_NEWS,
} from '#/components/catalog/product/calendar/calendarMockData.js';

const TABS = [
    { id: 'news', label: 'News' },
    { id: 'events', label: 'Events' },
];

export const CalendarCardDemo = memo(function CalendarCardDemo() {
    const [activeTabId, setActiveTabId] = useState('news');
    const [date, setDate] = useState(() => new Date());
    const [pickerOpen, setPickerOpen] = useState(false);

    return (
        <div className="w-full max-w-md">
            <CalendarCard
                tabs={TABS}
                activeTabId={activeTabId}
                onTabChange={setActiveTabId}
                date={date}
                onDateChange={setDate}
                pickerOpen={pickerOpen}
                onPickerToggle={setPickerOpen}
                allowedDates={MOCK_ALLOWED_DATES}
                onMonthChange={() => {}}
                renderPanel={(tabId) => (
                    <div className="no-scrollbar h-[506px] w-full overflow-y-scroll pt-3">
                        {tabId === 'news' ? (
                            <>
                                <p className="p-2 text-sm font-bold leading-none">{date.toLocaleDateString()}</p>
                                {MOCK_NEWS.map((event) => (
                                    <CalendarNewsItem key={event.event_id} event={event} LinkComponent={DemoAnchor} />
                                ))}
                            </>
                        ) : (
                            [MOCK_EVENT, MOCK_EVENT_NO_HOST].map((event) => (
                                <CalendarEventItem key={event.event_id} event={event} LinkComponent={DemoAnchor} />
                            ))
                        )}
                    </div>
                )}
            />
        </div>
    );
});
