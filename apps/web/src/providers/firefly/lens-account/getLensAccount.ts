import { type FireflyResponse, resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { LensAccountV2StatusResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Fetch the current Firefly account's Lens account creation record.
 * Not a cheap read: when the record's status is `success`, the backend does a live
 * wallet-signed Lens re-login to mint fresh tokens on every call — call lazily, never poll.
 */
export async function getLensAccount() {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/lens_account/account');
    const response = await fireflySessionHolder.fetch<FireflyResponse<LensAccountV2StatusResponse[]>>(url);
    return resolveFireflyResponseData(response);
}
