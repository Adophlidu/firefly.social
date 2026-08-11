import { PostType, type SocialSource } from '@dimensiondev/enums';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';

import { mergeThreadPosts } from '#/helpers/mergeThreadPosts.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export function getPostsSelector(source: SocialSource) {
    return (data: InfiniteData<Pageable<Post, PageIndicator | undefined> | undefined, string>) => {
        return mergeThreadPosts(
            source,
            uniqBy(
                data.pages.flatMap((x) => x?.data || []),
                (post) => {
                    if (post.mirrors?.length || post.type === PostType.Mirror) return `${post.postId}:mirror`;
                    return post.postId;
                },
            ),
        );
    };
}
