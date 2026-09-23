import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';
import { snapshotWorker } from '@dimensiondev/workers-client';

import type { SnapshotProposal } from '#/providers/snapshot/type.js';
import type { ResponseJson } from '#/types/utility.js';

export async function getProposals(ids: string[], signal?: AbortSignal) {
    if (!ids.length) return [];

    const res = await snapshotWorker.snapshot.proposals.$get(
        {
            query: { ids: ids.join(',') },
        },
        { init: { signal } },
    );
    const json = (await res.json()) as ResponseJson<SnapshotProposal[]>;

    return resolveResponseData(json);
}
