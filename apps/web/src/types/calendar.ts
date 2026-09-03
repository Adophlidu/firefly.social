import type { Event } from '@dimensiondev/ui/calendar/calendarTypes';

interface Response<T> {
    code: number;
    data: T;
    message: string;
    reason?: string;
}

export type EventResponse = Response<{
    events: Event[];
    page: {
        cursor: string;
        next: string;
    };
}>;

export type EventDatesResponse = Response<number[]>;
