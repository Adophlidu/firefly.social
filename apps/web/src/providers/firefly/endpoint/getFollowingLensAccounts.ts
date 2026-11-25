import { type FireflyResponse, resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { settings } from '#/settings/index.js';

/**
 * Lens account addresses of the wallets the signed-in Firefly account follows
 * (at most 50, the backend's cap), the authors of the Following Takes list as on
 * Android (`MaskXCommonApi.lensAccountList`). The path has no version prefix.
 */
export async function getFollowingLensAccounts(signal?: AbortSignal): Promise<string[]> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/lens/account/list');
    const response = await fireflySessionHolder.fetch<FireflyResponse<string[] | null>>(url, { signal });
    return resolveFireflyResponseData(response) ?? [];
}
