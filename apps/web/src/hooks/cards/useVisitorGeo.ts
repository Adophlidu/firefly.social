import { useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import type { VisitorGeo } from '#/helpers/cards/isCardsRestrictedLocation.js';

interface GeoResponse {
    data?: { country?: string | null; region?: string | null } | null;
}

const UNKNOWN_GEO: VisitorGeo = { country: null, region: null };

/** The visitor's location from `/api/geo`; any failure resolves to an unknown location. */
async function fetchVisitorGeo(): Promise<VisitorGeo> {
    try {
        const response = await fetch('/api/geo');
        if (!response.ok) return UNKNOWN_GEO;
        const { data } = (await response.json()) as GeoResponse;
        return { country: data?.country ?? null, region: data?.region ?? null };
    } catch {
        return UNKNOWN_GEO;
    }
}

/** The visitor's country and region (Vercel edge headers); both `null` outside Vercel or on failure. */
export function useVisitorGeo(enabled = true) {
    return useQuery({
        queryKey: ['geo', 'visitor'],
        queryFn: fetchVisitorGeo,
        enabled,
        staleTime: STALE_TIMES.INFINITY,
        retry: false,
    });
}
