import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { Wrapped2026OgReview } from '#/helpers/wrapped2026Og.js';
import { settings } from '#/settings/index.js';

interface SavedYearReviewJob {
    status: string;
    result: Wrapped2026OgReview | null;
}

/** Latest saved 2026 review for a Firefly display UID. Public, no login. */
export async function getSavedYearReview(uid: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, `/v1/year-review/2026/uid/${encodeURIComponent(uid)}`);
    const response = await fetchJson<Response<SavedYearReviewJob | null>>(url);
    return resolveFireflyResponseData(response);
}
