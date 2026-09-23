import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { GetTokenOptions, TokenWithMarketData } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getSingleCoin(options: GetTokenOptions) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/token/single_token', options);

    const response = await fireflySessionHolder.fetch<Response<TokenWithMarketData>>(url);
    return resolveFireflyResponseData(response);
}
