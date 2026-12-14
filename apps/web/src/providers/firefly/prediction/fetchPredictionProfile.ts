import { PredictionPlatform } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import { formatPolymarketProfile } from '#/helpers/formatPredictionProfile.js';
import { getPredictionPnlHistory } from '#/providers/firefly/prediction/getPredictionPnlHistory.js';
import { getProfile } from '#/providers/firefly/prediction/getProfile.js';
import { getUserStats } from '#/providers/prediction/polymarket/getUserStats.js';
import type { PredictionProfileDataForUI } from '#/types/prediction.js';

export async function fetchPredictionProfile(
    address: string,
    platform: PredictionPlatform,
): Promise<PredictionProfileDataForUI | undefined> {
    return runInSafeAsync(async () => {
        switch (platform) {
            case PredictionPlatform.Polymarket: {
                const profileData = await getProfile(address, true);
                const profile = profileData ? formatPolymarketProfile(profileData) : undefined;
                if (!profile) return;

                const [pnlHistory, largestWin] = await Promise.all([
                    runInSafeAsync(() => getPredictionPnlHistory(profile.proxy, platform)),
                    runInSafeAsync(() => getUserStats(profile.proxy)),
                ]);

                return {
                    ...profile,
                    pnl_history: pnlHistory,
                    largest_win: largestWin,
                } as PredictionProfileDataForUI;
            }
            default:
                safeUnreachable(platform);
                return;
        }
    });
}
