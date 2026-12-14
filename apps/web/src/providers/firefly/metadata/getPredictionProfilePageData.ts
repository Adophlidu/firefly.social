import { PredictionPlatform } from '@dimensiondev/enums';
import { runInSafeAsync, safeUnreachable } from '@dimensiondev/utils';
import { cache } from 'react';

import { getProfile } from '@/providers/firefly/prediction/getProfile.js';
import type { BetPortfolioItem } from '@/providers/types/Firefly.js';

type PredictionProfileMetadataSource = Pick<BetPortfolioItem, 'wallet' | 'proxy' | 'platform_name'>;

export const getPredictionProfilePageData = cache(
    async (address: string, platform: PredictionPlatform): Promise<PredictionProfileMetadataSource | null> => {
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
    },
);