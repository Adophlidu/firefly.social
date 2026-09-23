import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { ActivityInfoResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getFireflyActivityInfo(name: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/activity/info', {
        name,
    });
    const response = await fetchJson<ActivityInfoResponse>(url);
    return resolveFireflyResponseData(response);
}
