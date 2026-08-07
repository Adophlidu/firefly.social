import { produce } from 'immer';

import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { twitterSessionHolder } from '#/providers/twitter/SessionHolder.js';
import type { Post, Provider } from '#/providers/types/SocialMedia.js';
import { useTwitterLikeStore } from '#/store/useTwitterLikeStore.js';
import type { ClassType } from '#/types/utility.js';

function addLikeStatusToTweet(profileId: string, post: Post): Post {
    return produce(post, (draft) => {
        draft.hasLiked = useTwitterLikeStore.getState().isLiked(profileId, post.postId);

        for (const x of ['commentOn', 'root', 'quoteOn', 'mirrorOn'] as const) {
            if (x in draft && draft[x]) {
                draft[x] = addLikeStatusToTweet(profileId, draft[x]);
            }
        }

        return draft;
    });
}

const METHODS_BE_OVERRIDDEN = [
    'discoverPosts',
    'getCommentsById',
    'getLikedPostsByProfileId',
    'getRepliesPostsByProfileId',
    'searchPosts',
    'getBookmarks',
    'getPostsByProfileId',
    'getPostById',
] as const;

export function AddLikeStatusToTwitterPosts() {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        for (const key of METHODS_BE_OVERRIDDEN) {
            overrideProviderMethod(target, key, (method) => {
                const m = method as unknown as (
                    ...args: Parameters<Provider[typeof key]>
                ) => ReturnType<Provider[typeof key]>;
                return async (...args: Parameters<Provider[typeof key]>) => {
                    const result = await m.call(target.prototype, ...args);

                    const session = twitterSessionHolder.session;
                    if (!session?.profileId) return result;

                    // add like status to `Promise<Post>`
                    if (result && typeof result === 'object' && !('data' in result)) {
                        return addLikeStatusToTweet(session.profileId, result as Post);
                    }

                    // add like status to `Promise<Pageable<Post, PageIndicator>>`
                    if (
                        result &&
                        typeof result === 'object' &&
                        'data' in result &&
                        Array.isArray(result.data) &&
                        result.data.length > 0
                    ) {
                        return {
                            ...result,
                            data: result.data.map((post: Post) => addLikeStatusToTweet(session.profileId, post)),
                        };
                    }

                    return result;
                };
            });
        }

        return target;
    };
}
