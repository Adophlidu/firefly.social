import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { settings } from '#/settings/index.js';

export type YearReviewHatPlatform = 'twitter' | 'farcaster' | 'lens' | 'bsky' | 'account' | 'wallet';

export interface YearReviewHatIdentity {
    platform: YearReviewHatPlatform;
    /** Platform account id; for `account` the Firefly display uid, for `wallet` an EVM or Solana address. */
    platform_id: string;
}

interface YearReviewHatResult extends YearReviewHatIdentity {
    worn: boolean;
}

/** The endpoint accepts at most this many identities per request. */
export const YEAR_REVIEW_HAT_CHECK_MAX = 100;

/**
 * Whether each identity's Firefly account generated its 2026 year review, which puts a Santa hat on
 * its avatar. Public endpoint; results come back in request order.
 */
export async function checkYearReviewHats(infoList: YearReviewHatIdentity[]) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/year-review/2026/hat/check');
    const response = await fetchJson<Response<{ infoList: YearReviewHatResult[] }>>(url, {
        method: 'POST',
        body: JSON.stringify({ infoList }),
    });
    return resolveFireflyResponseData(response).infoList;
}
