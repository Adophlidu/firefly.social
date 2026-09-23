import type { PlatformIdentityKey } from '@dimensiondev/types/firefly';

import { fireflyWorkerEndpoint } from '#/providers/firefly/worker.js';

export async function resolveRelatedProfileParams(options?: Partial<Record<PlatformIdentityKey, string>>) {
    if (options?.bskyHandle) {
        const did = await fireflyWorkerEndpoint.convertBskyHandleToDid(options.bskyHandle);
        if (did) return { ...options, bskyDid: did };
    }
    return options ? { ...options } : {};
}
