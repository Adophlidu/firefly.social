import type { SocialSource } from '@dimensiondev/enums';

import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { deletePostFromQueryData } from '#/helpers/deletePostFromQueryData.js';
import type { Post, Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

export function SetQueryDataForReportPost(source: SocialSource) {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        overrideProviderMethod(target, 'reportPost', (method) => {
            const m = method as (post: Post) => Promise<boolean>;
            return async (post: Post) => {
                const result = await m?.call(target.prototype, post);

                if (post.postId) deletePostFromQueryData(source, post.postId);

                return result;
            };
        });

        return target;
    };
}
