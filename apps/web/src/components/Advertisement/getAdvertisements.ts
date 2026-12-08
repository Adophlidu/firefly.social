import { EMPTY_LIST } from '@dimensiondev/constants';
import { ActivityStatus, AdvertisementType, PageRoute } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { FALLBACK_ADVERTISEMENT } from '#/components/Advertisement/fallbackAdvertisement.js';
import { resolveActivityHref } from '#/helpers/normalizeActivityUrl.js';
import { getFireflyActivityList } from '#/providers/firefly/activity/getFireflyActivityList.js';
import type { Advertisement } from '#/types/advertisement.js';

// The Web3 Hotpot Giveaway campaign was released before it was ready; its ad
// entry is removed until the campaign is actually ready to go live.
const STATIC_ADS: Advertisement[] = [FALLBACK_ADVERTISEMENT];

// The compensation notice (FW-8448) is not a backend activity, so its banner is listed here. It goes first.
const FIREFLY_IS_BACK_ADVERTISEMENT: Advertisement = {
    sort: 0,
    image: '/image/advertisement/firefly-is-back.webp',
    link: PageRoute.FireflyIsBack,
    type: AdvertisementType.Link,
};

export async function getAdvertisements(): Promise<Advertisement[]> {
    const activities = await runInSafeAsync(() => getFireflyActivityList({ size: 20 }));
    const activityBannerAds: Advertisement[] = (activities?.data || EMPTY_LIST)
        .filter((activity) => activity.status !== ActivityStatus.Ended && !!activity.web_banner_url)
        .map((activity, index) => ({
            type: AdvertisementType.Link,
            image: activity.web_banner_url!,
            link: resolveActivityHref(activity),
            sort: index + 100,
        }));

    return [FIREFLY_IS_BACK_ADVERTISEMENT, ...activityBannerAds, ...STATIC_ADS];
}
