import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isZero } from '@dimensiondev/web3/numbers';
import urlcat from 'urlcat';

import { formatSnapshotActivityFromFirefly } from '#/helpers/formatSnapshotFromFirefly.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { getProposals } from '#/providers/snapshot/getProposals.js';
import type { DiscoverSnapshotsResponse, FollowingSnapshotActivity } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Following Snapshot feed. Replaces the followed-accounts branch of
 * getFollowingSnapshotActivity (POST /v1/timeline/snapshot) with
 * POST /v2/feed/following/snapshot. The by-address branch keeps using
 * getFollowingSnapshotActivity (/v1/user/timeline/snapshot).
 */
export async function getFollowingSnapshotFeed({
    indicator,
    signal,
}: {
    indicator?: PageIndicator;
    signal?: AbortSignal;
}) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/following/snapshot');

    const response = await fireflySessionHolder.fetchWithSession<DiscoverSnapshotsResponse>(url, {
        method: 'POST',
        signal,
        body: JSON.stringify({
            size: 20,
            cursor: indicator?.id && !isZero(indicator.id) ? indicator.id : undefined,
        }),
    });

    const data = resolveFireflyResponseData(response);
    const proposals = await getProposals(
        data.result.map((x) => x.metadata.proposal_id),
        signal,
    );

    const activities = data.result.map<FollowingSnapshotActivity>((x) => {
        const proposal = proposals.find((p) => p.id === x.metadata.proposal_id);

        return {
            ...formatSnapshotActivityFromFirefly(x),
            proposal,
        };
    });

    return createPageable(
        activities,
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, `${data.cursor}`) : undefined,
    );
}
