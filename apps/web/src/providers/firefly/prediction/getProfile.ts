import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PolymarketProfileData } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getProfile(address: string, isProxyAddress?: boolean) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/polymarket/profile/info');
    const response = await fireflySessionHolder.fetch<Response<PolymarketProfileData>>(url, {
        method: 'POST',
        body: JSON.stringify({ wallet: address, is_polymarketProxy: isProxyAddress }),
    });
    return resolveFireflyResponseData(response);
}
