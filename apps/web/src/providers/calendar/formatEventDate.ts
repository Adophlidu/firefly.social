import type { Event, ParsedEvent } from '@dimensiondev/ui/calendar/calendarTypes';

export function formatEventDate(event: Event): ParsedEvent {
    return {
        ...event,
        event_date: +event.event_date * 1000,
    };
}
