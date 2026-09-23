import { EMPTY_LIST } from '@dimensiondev/constants';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { getAllPlatformProfileByIdentity } from '#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js';

export function useAllProfiles(identity?: FireflyIdentity) {
    return useQuery({
        queryKey: ['all-profiles', identity?.source, identity?.id],
        async queryFn() {
            if (!identity) return EMPTY_LIST;
            return getAllPlatformProfileByIdentity(identity, false);
        },
        staleTime: STALE_TIMES.MINUTE_5,
        enabled: !!identity,
    });
}
