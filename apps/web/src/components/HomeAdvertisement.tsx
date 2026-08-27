'use client';

import { envs } from '@dimensiondev/envs/web';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { useQuery } from '@tanstack/react-query';

import { AdvertisementItem } from '#/components/Advertisement/AdvertisementItem.js';
import { STALE_TIMES } from '#/constants/query.js';
import { dynamic } from '#/esm/dynamic.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import type { Advertisement } from '#/types/advertisement.js';

const AdvertisementSwiper = dynamic(
    () => import('#/components/Advertisement/AdvertisementSwiper.js').then((module) => module.AdvertisementSwiper),
    {
        ssr: false,
        loading: () => <AdvertisementSkeleton />,
    },
);

export function HomeAdvertisement() {
    const { data: ads, isLoading } = useQuery({
        queryKey: ['home-advertisements'],
        queryFn: ({ signal }) => fetchJson<Advertisement[]>('/api/advertisements', { signal }),
        staleTime: STALE_TIMES.HOUR_1,
    });
    const origin = parseUrl(envs.external.NEXT_PUBLIC_SITE_URL)?.origin ?? '';

    if (isLoading) return <AdvertisementSkeleton />;
    if (!ads?.length) return null;
    if (ads.length === 1)
        return (
            <div className="ff-advertisement">
                <AdvertisementItem ad={ads[0]} origin={origin} />
            </div>
        );

    return <AdvertisementSwiper items={ads} origin={origin} />;
}
