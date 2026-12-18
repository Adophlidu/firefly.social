import { EMPTY_LIST } from '@dimensiondev/constants';
import type { EventProvider } from '@dimensiondev/ui/calendar/calendarTypes';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { settings } from '#/settings/index.js';
import type { EventDatesResponse } from '#/types/calendar.js';

export async function getAvailableDates(type: EventProvider, start_date: number, end_date: number) {
    const response = await fetchJson<EventDatesResponse>(
        urlcat(settings.FIREFLY_ROOT_URL, '/v1/calendar/crypto_event_date_list', {
            provider_type: type,
            start_date: start_date / 1000,
            end_date: end_date / 1000,
        }),
    );
    return (response.data || EMPTY_LIST).map((x) => x * 1000);
}
