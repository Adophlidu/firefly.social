import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { settings } from '#/settings/index.js';

export type FarcasterOgBadgeValue = 'none' | 'lens-only' | 'farcaster-only' | 'both';

interface FarcasterOgBadgeResult {
    id: string;
    badge: FarcasterOgBadgeValue;
}

export interface FarcasterOgBadgesResponse {
    lens: FarcasterOgBadgeResult[];
    farcaster: FarcasterOgBadgeResult[];
}

/** The endpoint accepts at most this many ids per request, Lens and Farcaster combined. */
export const FARCASTER_OG_BADGES_MAX_IDS = 25;

/**
 * Looks up the Farcaster OG badge of Lens accounts (by account address) and Farcaster users
 * (by FID). Public endpoint, so signed-out viewers see badges too.
 */
export async function getFarcasterOgBadges(lensIds: string[], fcIds: string[]) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/misc/fcog-badges');
    const response = await fetchJson<Response<FarcasterOgBadgesResponse>>(url, {
        method: 'POST',
        body: JSON.stringify({ lensIds, fcIds }),
    });
    return resolveFireflyResponseData(response);
}
