'use client';

import { EventTime } from '@dimensiondev/ui/EventTime';
import { useState } from 'react';

export function EventTimeDemo() {
    const [endDate] = useState(() => new Date().toISOString());
    return (
        <EventTime
            event={{ id: 'demo', endDate }}
            todayLabel="Today"
            yesterdayLabel="Yesterday"
            tomorrowLabel="Tomorrow"
        />
    );
}
