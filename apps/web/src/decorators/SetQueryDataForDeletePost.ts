import type { SocialSource } from '@dimensiondev/enums';

import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { deletePostFromQueryData } from '#/helpers/deletePostFromQueryData.js';
import type { Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

export function SetQueryDataForDeletePost(source: SocialSource) {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        overrideProviderMethod(target, 'deletePost', (method) => {
            const m = method as (postId: string) => Promise<boolean>;
            return async (postId: string) => {
                const result = await m?.call(target.prototype, postId);

                if (postId) deletePostFromQueryData(source, postId);

                return result;
            };
        });

        return target;
    };
}
