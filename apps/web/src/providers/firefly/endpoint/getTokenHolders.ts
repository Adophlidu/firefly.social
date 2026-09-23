import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Response } from '#/providers/types/Firefly.js';
import type { TokenHoldersResponse } from '#/providers/types/TokenHolder.js';
import { settings } from '#/settings/index.js';

/**
 * Top holders of a token. The endpoint is public and returns `null` when it has
 * no holder data for the token (the holders tab is hidden in that case).
 */
export async function getTokenHolders(chainId: number, address: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/token/holder', {
        chain_id: chainId,
        address,
    });
    const response = await fireflySessionHolder.fetch<Response<TokenHoldersResponse | null>>(url);
    return resolveFireflyResponseData(response);
}
