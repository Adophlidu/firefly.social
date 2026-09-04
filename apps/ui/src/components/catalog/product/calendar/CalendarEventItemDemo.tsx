'use client';

import { CalendarEventItem } from '@dimensiondev/ui/calendar/CalendarEventItem';
import { memo } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';
import { MOCK_EVENT, MOCK_EVENT_NO_HOST } from '#/components/catalog/product/calendar/calendarMockData.js';

export const CalendarEventItemDemo = memo(function CalendarEventItemDemo() {
    return (
        <div className="w-full max-w-md rounded-b-xl border border-t-0 border-secondaryLine px-2">
            <CalendarEventItem event={MOCK_EVENT} LinkComponent={DemoAnchor} />
            <CalendarEventItem event={MOCK_EVENT_NO_HOST} LinkComponent={DemoAnchor} />
        </div>
    );
});
