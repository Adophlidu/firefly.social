import type { SocialSource } from '@dimensiondev/enums';

import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { deletePostFromQueryData } from '#/helpers/deletePostFromQueryData.js';
import { patchPostQueryData } from '#/helpers/patchPostQueryData.js';
import type { Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

export function SetQueryDataForDeletePost(source: SocialSource) {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        overrideProviderMethod(target, 'deletePost', (method) => {
            const m = method as (postId: string) => Promise<boolean>;
            return async (postId: string) => {
                const result = await m?.call(target.prototype, postId);

                if (result && postId) {
                    deletePostFromQueryData(source, postId);
                    patchPostQueryData(source, postId, (draft) => {
                        draft.isHidden = true;
                    });
                }

                return result;
            };
        });

        return target;
    };
}
