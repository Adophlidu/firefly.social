import type { SocialSource } from '@dimensiondev/enums';

import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import type { Provider } from '#/providers/types/SocialMedia.js';
import { fillBookmarkStatusForPosts } from '#/services/fillBookmarkStatusForPosts.js';
import type { ClassType } from '#/types/utility.js';

const METHODS_BE_OVERRIDDEN = [
    'getCommentsById',
    'discoverPosts',
    'discoverPostsById',
    'getPostsByProfileId',
    'getHiddenComments',
] as const;

export function AddBookmarkStatusForPosts(source: SocialSource) {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        for (const key of METHODS_BE_OVERRIDDEN) {
            overrideProviderMethod(target, key, (method) => {
                const m = method as unknown as (
                    ...args: Parameters<Provider[typeof key]>
                ) => ReturnType<Provider[typeof key]>;
                return async (...args: Parameters<Provider[typeof key]>) => {
                    const result = await m.call(target.prototype, ...args);

                    if (result.data?.length) {
                        const posts = await fillBookmarkStatusForPosts(result.data, source);
                        result.data = posts;
                    }

                    return result;
                };
            });
        }

        return target;
    };
}
