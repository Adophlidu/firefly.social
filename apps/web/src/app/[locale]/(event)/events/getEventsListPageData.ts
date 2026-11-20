import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';

import { SSR_LIST_LIMIT } from '#/constants/ssr.js';
import { type ActivityListInitialData, buildActivityListInitialData } from '#/helpers/buildActivityListInitialData.js';
import { getFireflyActivityList } from '#/providers/firefly/activity/getFireflyActivityList.js';

export async function getEventsListPageData(): Promise<ActivityListInitialData> {
    'use cache';
    cacheLife({ revalidate: 60 });
    const indicator = createIndicator(undefined, '', SSR_LIST_LIMIT);
    const page = await runInSafeAsync(() => getFireflyActivityList({ indicator, size: SSR_LIST_LIMIT }));
    return buildActivityListInitialData(page ?? createPageable([], indicator));
}
