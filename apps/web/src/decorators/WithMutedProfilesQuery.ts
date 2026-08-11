import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { isServer } from '@tanstack/react-query';

import { queryMutedProfiles } from '#/batches/queryMutedProfiles.js';
import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import type { FireflyIdentity } from '#/providers/types/Firefly.js';
import type { Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

const METHODS_BE_OVERRIDDEN = [
    'getChannelMembers',
    'getChannelFollowers',
    'getFollowers',
    'getFollowings',
    'getMutualFollowers',
    'getLikeReactors',
    'getRepostReactors',
    'searchProfiles',
    'getBlockedProfiles',
] as const;

export function WithMutedProfilesQuery() {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        if (isServer) return target;

        for (const key of METHODS_BE_OVERRIDDEN) {
            if (!target.prototype[key]) continue;

            overrideProviderMethod(target, key, (method) => {
                const m = method as unknown as (
                    ...args: Parameters<Provider[typeof key]>
                ) => ReturnType<Provider[typeof key]>;
                return async (...args: Parameters<Provider[typeof key]>) => {
                    const pageable = await m.apply(target, args);
                    const identifiers: FireflyIdentity[] = pageable.data.map((x) => ({
                        source: x.source,
                        id: x.profileId,
                    }));

                    if (identifiers.length) {
                        runInSafeAsync(() => queryMutedProfiles(identifiers));
                    }
                    return pageable;
                };
            });
        }

        return target;
    };
}
