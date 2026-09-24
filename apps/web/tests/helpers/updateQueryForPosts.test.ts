import { Source } from '@dimensiondev/enums';
import { afterEach, describe, expect, test } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { updateQueryForPosts } from '#/helpers/updateQueryForPosts.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function page(post: Pick<Post, 'postId' | 'hasLiked'>) {
    return { pages: [{ data: [post] }], pageParams: [undefined] };
}

describe('updateQueryForPosts', () => {
    const scope = resolveFollowingQueryScope('update-query-for-posts');
    const followingKey = followingQueryKeys.posts(scope, [Source.Twitter]);

    afterEach(() => {
        queryClient.removeQueries({ queryKey: followingKey });
    });

    test('patches likes on the following posts timeline', () => {
        queryClient.setQueryData(followingKey, page({ postId: 'tweet-1', hasLiked: false }));

        updateQueryForPosts(Source.Twitter, (posts) => {
            for (const post of posts) {
                if (post.postId === 'tweet-1') post.hasLiked = true;
            }
        });

        expect(queryClient.getQueryData(followingKey)).toEqual(page({ postId: 'tweet-1', hasLiked: true }));
    });
});
