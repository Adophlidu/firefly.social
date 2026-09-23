import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PerpsActivityDetail } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Fetch a single perps trade by its tx_key. Used by the perps OG image route
 * (runs server-side; the endpoint is @SELECTABLE() and works without a session).
 */
export async function getPerpsDetail(txKey: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/perps/detail', { tx_key: txKey });
    const response = await fireflySessionHolder.fetch<PerpsActivityDetail>(url);
    return resolveFireflyResponseData(response);
}
