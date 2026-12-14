import { PredictionPlatform } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { cacheLife } from 'next/cache.js';

import { getProfile } from '#/providers/firefly/prediction/getProfile.js';
import type { BetPortfolioItem } from '#/providers/types/Firefly.js';

type PredictionProfileMetadataSource = Pick<BetPortfolioItem, 'wallet' | 'proxy' | 'platform_name'>;

export async function getPredictionProfilePageData(
    address: string,
    platform: PredictionPlatform,
): Promise<PredictionProfileMetadataSource | null> {
    'use cache';
    cacheLife({ revalidate: 60 });

    return (
        (await runInSafeAsync(async () => {
            switch (platform) {
                case PredictionPlatform.Polymarket: {
                    const data = await getProfile(address, true);
                    if (!data) return null;

                    return {
                        wallet: data.wallet,
                        proxy: data.proxy,
                        platform_name: data.platform_name,
                    };
                }
                default:
                    safeUnreachable(platform);
                    return null;
            }
        })) ?? null
    );
}
