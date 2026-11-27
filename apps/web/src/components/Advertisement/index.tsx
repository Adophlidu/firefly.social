import { envs } from '@dimensiondev/envs/web';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { Suspense } from 'react';

import { AdvertisementItem } from '#/components/Advertisement/AdvertisementItem.js';
import { FALLBACK_ADVERTISEMENT } from '#/components/Advertisement/fallbackAdvertisement.js';
import { getAdvertisements } from '#/components/Advertisement/getAdvertisements.js';
import { dynamic } from '#/esm/dynamic.js';
import { logger } from '#/libs/Logger.js';

const AdvertisementSwiper = dynamic(
    () => import('#/components/Advertisement/AdvertisementSwiper.js').then((m) => m.AdvertisementSwiper),
    {
        ssr: false,
        loading: () => <AdvertisementSkeleton />,
    },
);

export function Advertisement() {
    return (
        <Suspense fallback={<AdvertisementSkeleton />}>
            <AdvertisementContent />
        </Suspense>
    );
}

async function AdvertisementContent() {
    const origin = parseUrl(envs.external.NEXT_PUBLIC_SITE_URL)?.origin ?? '';

    try {
        const ads = await getAdvertisements();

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
        return (
            <div className="ff-advertisement">
                <AdvertisementItem ad={FALLBACK_ADVERTISEMENT} origin={origin} />
            </div>
        );
    }
}
