import { createBatcher } from '@dimensiondev/utils/createBatcher';

import {
    checkYearReviewHats,
    YEAR_REVIEW_HAT_CHECK_MAX,
    type YearReviewHatIdentity,
} from '#/providers/firefly/endpoint/checkYearReviewHats.js';

function makeKey({ platform, platform_id }: YearReviewHatIdentity) {
    return `${platform}:${platform_id}`;
}

async function fetcher(identities: YearReviewHatIdentity[]): Promise<Record<string, boolean>> {
    if (identities.length === 0) return {};
    const results = await checkYearReviewHats(identities);
    // Results follow the request order.
    return Object.fromEntries(identities.map((identity, i) => [makeKey(identity), results[i]?.worn === true]));
}

const batchedFetch = createBatcher<YearReviewHatIdentity, boolean>('fetchYearReviewHat', fetcher, {
    makeKey,
    size: YEAR_REVIEW_HAT_CHECK_MAX,
    wait: 50,
    onMissing: () => false,
});

/** Whether the identity wears the 2026 year review Santa hat; concurrent calls share one request. */
export async function fetchYearReviewHat(identity: YearReviewHatIdentity) {
    return (await batchedFetch(identity)) ?? false;
}
