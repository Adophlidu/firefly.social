import { cacheLife } from 'next/cache.js';

import { EventsList } from '#/app/[locale]/(event)/events/EventsList.js';
import { getEventsListPageData } from '#/app/[locale]/(event)/events/getEventsListPageData.js';

export default async function Page() {
    'use cache';
    cacheLife({ revalidate: 60 });
    const initialActivityListPage = await getEventsListPageData();

    return <EventsList initialActivityListPage={initialActivityListPage} />;
}
