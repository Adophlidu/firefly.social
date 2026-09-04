'use client';

import { CalendarNewsItem } from '@dimensiondev/ui/calendar/CalendarNewsItem';
import { memo } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';
import { MOCK_NEWS } from '#/components/catalog/product/calendar/calendarMockData.js';

export const CalendarNewsItemDemo = memo(function CalendarNewsItemDemo() {
    return (
        <div className="w-full max-w-md rounded-b-xl border border-t-0 border-secondaryLine px-2 text-sm">
            <p className="p-2 font-bold leading-none">{new Date().toLocaleDateString()}</p>
            {MOCK_NEWS.map((event) => (
                <CalendarNewsItem key={event.event_id} event={event} LinkComponent={DemoAnchor} />
            ))}
        </div>
    );
});
