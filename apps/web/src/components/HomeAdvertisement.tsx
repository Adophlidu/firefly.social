'use client';

import { envs } from '@dimensiondev/envs/web';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { useQuery } from '@tanstack/react-query';

import { AdvertisementList } from '#/components/Advertisement/AdvertisementList.js';
import { FALLBACK_ADVERTISEMENT } from '#/components/Advertisement/fallbackAdvertisement.js';
import { STALE_TIMES } from '#/constants/query.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import type { Advertisement } from '#/types/advertisement.js';

export function HomeAdvertisement() {
    const {
        data: ads,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['home-advertisements'],
        queryFn: ({ signal }) => fetchJson<Advertisement[]>('/api/advertisements', { signal }),
        staleTime: STALE_TIMES.HOUR_1,
        // One retry: a failing API falls back to the download ad instead of holding the skeleton (#12578 L2).
        retry: 1,
    });
    const origin = parseUrl(envs.external.NEXT_PUBLIC_SITE_URL)?.origin ?? '';
    const items = isError ? [FALLBACK_ADVERTISEMENT] : ads;

    if (isLoading) return <AdvertisementSkeleton />;
    if (!items?.length) return null;

    return <AdvertisementList items={items} origin={origin} />;
}
