import { EMPTY_LIST } from '@dimensiondev/constants';
import { ActivityStatus, AdvertisementType } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { Suspense } from 'react';

import { AdvertisementItem } from '#/components/Advertisement/AdvertisementItem.js';
import { dynamic } from '#/esm/dynamic.js';
import { logger } from '#/libs/Logger.js';
import { getFireflyActivityList } from '#/providers/firefly/activity/getFireflyActivityList.js';
import type { Advertisement as AdvertisementInterface } from '#/types/advertisement.js';

const AdvertisementSwiper = dynamic(
    () => import('#/components/Advertisement/AdvertisementSwiper.js').then((m) => m.AdvertisementSwiper),
    {
        ssr: false,
        loading: () => <AdvertisementSkeleton />,
    },
);

const STATIC_ADS: AdvertisementInterface[] = [
    {
        sort: 0,
        image: 'https://media.firefly.land/advertisement/download.png',
        link: 'https://about.firefly.social/',
        type: AdvertisementType.Link,
    },
];

async function fetchAdvertisements(): Promise<AdvertisementInterface[]> {
    const activities = await runInSafeAsync(() =>
        getFireflyActivityList({
            size: 20,
        }),
    );
    const activityBannerAds: AdvertisementInterface[] = (activities?.data || EMPTY_LIST)
        .filter((activity) => activity.status !== ActivityStatus.Ended && !!activity.web_banner_url)
        .map((activity, index) => ({
            type: AdvertisementType.Link,
            image: activity.web_banner_url!,
            link: activity.url,
            sort: index + 100,
        }));

    return [...activityBannerAds, ...STATIC_ADS];
}

async function AdvertisementContent() {
    try {
        const ads = await fetchAdvertisements();
        const origin = parseUrl(envs.external.NEXT_PUBLIC_SITE_URL)?.origin ?? '';

        if (!ads.length) return null;
        if (ads.length === 1)
            return (
                <div className="ff-advertisement">
                    <AdvertisementItem ad={ads[0]} origin={origin} />
                </div>
            );

        return <AdvertisementSwiper items={ads} origin={origin} />;
    } catch (error) {
        logger.error(`Failed to fetch advertisement: ${error}`);
        return null;
    }
}

export function Advertisement() {
    // Stream the ad independently so a cache-miss fetch never blocks the page shell.
    return (
        <Suspense fallback={<AdvertisementSkeleton />}>
            <AdvertisementContent />
        </Suspense>
    );
}
