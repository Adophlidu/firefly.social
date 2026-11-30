import { envs } from '@dimensiondev/envs/web';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { Suspense } from 'react';

import { AdvertisementList } from '#/components/Advertisement/AdvertisementList.js';
import { FALLBACK_ADVERTISEMENT } from '#/components/Advertisement/fallbackAdvertisement.js';
import { getAdvertisements } from '#/components/Advertisement/getAdvertisements.js';
import { logger } from '#/libs/Logger.js';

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
        return <AdvertisementList items={ads} origin={origin} />;
    } catch (error) {
        logger.error(`Failed to fetch advertisement: ${error}`);
        return <AdvertisementList items={[FALLBACK_ADVERTISEMENT]} origin={origin} />;
    }
}
