import type { EventProvider } from '@dimensiondev/ui/calendar/calendarTypes';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { addDays, startOfMonth, subMonths } from 'date-fns';

import { getAvailableDates } from '#/providers/calendar/getAvailableDates.js';

function availableDatesOptions(type: EventProvider, date: Date, enabled: boolean) {
    // include the previous month so the week strip can step back across a month boundary
    const startTime = startOfMonth(subMonths(date, 1)).getTime();
    const endTime = addDays(startOfMonth(date), 45).getTime();
    return queryOptions({
        enabled,
        queryKey: ['available-dates', type, startTime, endTime],
        queryFn: () => getAvailableDates(type, startTime, endTime),
    });
}

/** Available event dates as raw timestamps in milliseconds. */
export function useAvailableDates(type: EventProvider, date: Date, enabled = true) {
    return useQuery(availableDatesOptions(type, date, enabled));
}

/** Available event dates as locale date strings — the format DatePicker's `allowedDates` compares against. */
export function useAllowedDateStrings(type: EventProvider, date: Date, enabled = true) {
    return useQuery({
        ...availableDatesOptions(type, date, enabled),
        select: (dates) => dates.map((x) => new Date(x).toLocaleDateString()),
    });
}
