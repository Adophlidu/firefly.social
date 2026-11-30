'use client';

import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { AdvertisementItem } from '#/components/Advertisement/AdvertisementItem.js';
import { FALLBACK_ADVERTISEMENT } from '#/components/Advertisement/fallbackAdvertisement.js';
import { filterLoadableAdvertisements } from '#/components/Advertisement/filterLoadableAdvertisements.js';
import { STALE_TIMES } from '#/constants/query.js';
import { dynamic } from '#/esm/dynamic.js';
import type { Advertisement } from '#/types/advertisement.js';

const AdvertisementSwiper = dynamic(
    () => import('#/components/Advertisement/AdvertisementSwiper.js').then((module) => module.AdvertisementSwiper),
    {
        ssr: false,
        loading: () => <AdvertisementSkeleton />,
    },
);

interface AdvertisementListProps {
    items: Advertisement[];
    origin: string;
}

// Shows the skeleton until every banner image is checked, so a broken one never flashes as a blank slide.
export const AdvertisementList = memo(function AdvertisementList({ items, origin }: AdvertisementListProps) {
    const { data: loadable, isPending } = useQuery({
        queryKey: ['loadable-advertisements', items.map((ad) => ad.image)],
        queryFn: () => filterLoadableAdvertisements(items),
        staleTime: STALE_TIMES.HOUR_1,
    });

    if (isPending) return <AdvertisementSkeleton />;

    const ads = loadable?.length ? loadable : [FALLBACK_ADVERTISEMENT];
    if (ads.length === 1)
        return (
            <div className="ff-advertisement">
                <AdvertisementItem ad={ads[0]} origin={origin} />
            </div>
        );

    return <AdvertisementSwiper items={ads} origin={origin} />;
});
