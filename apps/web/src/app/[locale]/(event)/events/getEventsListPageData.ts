import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';

import { type ActivityListInitialData, buildActivityListInitialData } from '#/helpers/buildActivityListInitialData.js';
import { getFireflyActivityList } from '#/providers/firefly/activity/getFireflyActivityList.js';

export async function getEventsListPageData(): Promise<ActivityListInitialData> {
    'use cache';
    cacheLife({ revalidate: 60 });
    const indicator = createIndicator(undefined, '');
    const page = await runInSafeAsync(() => getFireflyActivityList({ indicator }));
    return buildActivityListInitialData(page ?? createPageable([], indicator));
}
