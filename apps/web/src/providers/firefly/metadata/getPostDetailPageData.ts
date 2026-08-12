import type { SocialSource } from '@dimensiondev/enums';
import { UnauthorizedError } from '@dimensiondev/utils/error';
import { cache } from 'react';

import { compactPostForPageTransfer } from '#/helpers/compactPostForPageTransfer.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { getPostById } from '#/services/getPostById.js';

// react `cache()` memoizes by argument identity — layout's generateMetadata and page.tsx share
// this one fetch per request.
export const getPostDetailPageData = cache(async (source: SocialSource, postId: string) => {
    let post: Post | null | undefined;
    let unauthorized = false;

    try {
        post = await getPostById(source, postId);
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            unauthorized = true;
        } else {
            post = undefined;
        }
    }

    if (!post) {
        return { post, unauthorized };
    }

    return {
        post: compactPostForPageTransfer(post),
        unauthorized,
    };
});
