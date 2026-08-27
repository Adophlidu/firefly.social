import { Suspense } from 'react';

import { EventsList, EventsListFallback, EventsListFrame } from '#/app/[locale]/(event)/events/EventsList.js';
import { getEventsListPageData } from '#/app/[locale]/(event)/events/getEventsListPageData.js';

export default async function Page() {
    const initialActivityListPage = await getEventsListPageData();

    return (
        <EventsListFrame>
            <Suspense fallback={<EventsListFallback initialActivityListPage={initialActivityListPage} />}>
                <EventsList initialActivityListPage={initialActivityListPage} />
            </Suspense>
        </EventsListFrame>
    );
}
