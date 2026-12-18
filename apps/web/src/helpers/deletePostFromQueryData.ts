import type { SocialSource } from '@dimensiondev/enums';

import { updateQueryForPosts } from '#/helpers/updateQueryForPosts.js';

export function deletePostFromQueryData(source: SocialSource, postId: string) {
    updateQueryForPosts(source, (posts) => {
        for (let i = posts.length - 1; i >= 0; i -= 1) {
            if (posts[i].postId === postId) posts.splice(i, 1);
        }
    });
}
