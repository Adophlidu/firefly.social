import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';

import { getAllRelatedProfileInfo } from '#/providers/firefly/endpoint/getAllRelatedProfileInfo.js';

export async function getFireflyProfilePageData(uid: string) {
    'use cache';
    cacheLife({ revalidate: 300 });
    return runInSafeAsync(() => getAllRelatedProfileInfo({ uid }));
}
