import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isZero } from '@dimensiondev/web3/numbers';
import urlcat from 'urlcat';

import { formatSnapshotActivityFromFirefly } from '#/helpers/formatSnapshotFromFirefly.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { getProposals } from '#/providers/snapshot/getProposals.js';
import type { DiscoverSnapshotsResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface DiscoverSnapshotFeedOptions {
    withSession?: boolean;
}

/**
 * Discover Snapshot feed. Replaces discoverSnapshotActivity (GET /v2/discover/snapshot/timeline)
 * with GET /v2/feed/discover/snapshot. Both delegate to the same fetchDiscoverSnapshotTimeline.
 */
export async function getDiscoverSnapshotFeed(
    indicator?: PageIndicator,
    signal?: AbortSignal,
    options?: DiscoverSnapshotFeedOptions,
) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/discover/snapshot', {
        size: indicator?.size ?? 20,
        cursor: indicator?.id && !isZero(indicator.id) ? indicator.id : undefined,
    });

    const response = await fireflySessionHolder.fetch<DiscoverSnapshotsResponse>(
        url,
        { signal },
        {
            withSession: options?.withSession,
        },
    );

    const data = resolveFireflyResponseData(response);
    const proposals = await getProposals(
        data.result.map((x) => x.metadata.proposal_id),
        signal,
    ).catch((error: unknown) => {
        if (signal?.aborted) throw error;
        return [];
    });

    const activities = data.result.map((x) => {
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
