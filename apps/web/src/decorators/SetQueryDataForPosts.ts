import { Source } from '@dimensiondev/enums';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { compact } from 'lodash-es';

import { queryMutedProfiles } from '#/batches/queryMutedProfiles.js';
import { queryClient } from '#/configs/queryClient.js';
import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { getProfileHandleKey } from '#/helpers/getProfileHandleKey.js';
import { mergePostDetailCache } from '#/helpers/mergePostDetailCache.js';
import { prefetchPostLinks } from '#/helpers/prefetchPostLinks.js';
import type { Post, Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

const METHODS_BE_OVERRIDDEN = [
    'searchPosts',
    'discoverPosts',
    'discoverPostsById',
    'getCommentsById',
    'getPostsByProfileId',
    'getRepliesPostsByProfileId',
    'getLikedPostsByProfileId',
    'getMediaPostsByProfileId',
] as const;

export function SetQueryDataForPosts<T extends ClassType<Provider>>(target: T): T {
    for (const key of METHODS_BE_OVERRIDDEN) {
        overrideProviderMethod(target, key, (method) => {
            const m = method as (...args: Parameters<Provider[typeof key]>) => Promise<Pageable<Post, PageIndicator>>;
            return async (...args: Parameters<Provider[typeof key]>) => {
                const result = await m.apply(target.prototype, args);

                // Warm the client cache only. On the server the global QueryCache is a module
                // singleton shared across requests — writing here causes memory growth and, when
                // accidentally dehydrated, multi-megabyte HTML payloads.
                if (typeof window !== 'undefined') {
                    result.data.forEach((post) => {
                        queryClient.setQueryData(
                            [post.source, 'post-detail', post.postId],
                            (oldData: Post | undefined) => mergePostDetailCache(post, oldData),
                        );
                        if (post.source !== Source.Farcaster) {
                            const queryKeyGroups = [];
                            for (const identity of [post.author.profileId, getProfileHandleKey(post.author)]) {
                                queryKeyGroups.push(['profile', post.source, identity]);
                            }

                            queryKeyGroups.forEach((queryKey) => {
                                if (!queryClient.getQueryData(queryKey)) {
                                    queryClient.setQueryData(queryKey, post.author);
                                }
                            });
                        }
                    });

                    const identifiers = result.data.map((x) => ({
                        source: x.source,
                        id: x.author.profileId,
                    }));

                    if (identifiers.length) {
                        runInSafeAsync(() => queryMutedProfiles(identifiers));
                    }

                    /**
                     * No need to await prefetching here
                     * Will update query when prefetching is done
                     */
                    prefetchPostLinks(
                        result.data.map((x) =>
                            compact([x.metadata.content?.oembedUrl, ...(x.metadata.content?.oembedUrls ?? [])]),
                        ),
                    );
                }

                return result;
            };
        });
    }

    return target;
}
