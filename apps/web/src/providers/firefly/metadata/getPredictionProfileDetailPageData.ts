import type { PredictionPlatform } from '@dimensiondev/enums';
import { cacheLife } from 'next/cache.js';

import { PROFILE_PAGE_DATA_DEADLINE_MS, withServerDeadline } from '#/helpers/withDeadline.js';
import { logger } from '#/libs/Logger.js';
import { fetchPredictionProfile } from '#/providers/firefly/prediction/fetchPredictionProfile.js';
import type { PredictionProfileDataForUI } from '#/types/prediction.js';

type PredictionProfileDetailResult =
    | { kind: 'active'; profile: PredictionProfileDataForUI }
    | { kind: 'absent' }
    | { kind: 'pending' };

async function getCachedPredictionProfile(address: string, platform: PredictionPlatform) {
    'use cache';
    cacheLife({ revalidate: 60 });

    return (await fetchPredictionProfile(address, platform, true)) ?? null;
}

/**
 * The prediction backend can take 30s+ for an uncached wallet, past the 15s function cap.
 * A deadline miss defers the profile to the client (FW-8112); the timed-out fetch keeps
 * running and warms the cache for the next request.
 */
export async function getPredictionProfileDetailPageData(
    address: string,
    platform: PredictionPlatform,
): Promise<PredictionProfileDetailResult> {
    const result = await withServerDeadline(
        () => getCachedPredictionProfile(address, platform),
        PROFILE_PAGE_DATA_DEADLINE_MS,
    );
    if (!result.done) {
        logger.warn('[ssr-deadline] prediction profile fetch timed out', { platform, address });
        return { kind: 'pending' };
    }
    return result.value ? { kind: 'active', profile: result.value } : { kind: 'absent' };
}
