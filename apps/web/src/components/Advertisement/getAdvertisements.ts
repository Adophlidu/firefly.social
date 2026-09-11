import { EMPTY_LIST } from '@dimensiondev/constants';
import { ActivityStatus, AdvertisementType } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { getFireflyActivityList } from '#/providers/firefly/activity/getFireflyActivityList.js';
import type { Advertisement } from '#/types/advertisement.js';

const STATIC_ADS: Advertisement[] = [
    {
        sort: 1,
        image: '/image/lpl-grand-finals.webp',
        link: '/post/x/2097944711172608212',
        type: AdvertisementType.Link,
    },
    {
        sort: 0,
        image: 'https://media.firefly.land/advertisement/download.png',
        link: 'https://about.firefly.social/',
        type: AdvertisementType.Link,
    },
];

export async function getAdvertisements(): Promise<Advertisement[]> {
    const activities = await runInSafeAsync(() => getFireflyActivityList({ size: 20 }));
    const activityBannerAds: Advertisement[] = (activities?.data || EMPTY_LIST)
        .filter((activity) => activity.status !== ActivityStatus.Ended && !!activity.web_banner_url)
        .map((activity, index) => ({
            type: AdvertisementType.Link,
            image: activity.web_banner_url!,
            link: activity.url,
            sort: index + 100,
        }));

    return [...activityBannerAds, ...STATIC_ADS];
}
