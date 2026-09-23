import type { Locale } from '@dimensiondev/enums';
import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { FifaGroupScoreListData } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getFifaGroupScores(locale?: Locale): Promise<FifaGroupScoreListData> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/fifa/groups/score', { locale });
    const response = await fetchJson<Response<FifaGroupScoreListData>>(url, {
        method: 'GET',
    });
    const data = resolveFireflyResponseData(response);

    return {
        groups: Array.isArray(data?.groups) ? data.groups : [],
    };
}
