import type { SocialSource } from '@dimensiondev/enums';
import { UnauthorizedError } from '@dimensiondev/utils/error';
import { cacheLife } from 'next/cache.js';
import { cache } from 'react';

import { compactPostForPageTransfer } from '#/helpers/compactPostForPageTransfer.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { getPostById } from '#/services/getPostById.js';

async function getCachedPostDetailPageData(source: SocialSource, postId: string) {
    'use cache';
    cacheLife({ revalidate: 300 });

    const post = await getPostById(source, postId);
    return compactPostForPageTransfer(post);
}

// React `cache()` keeps generateMetadata and page.tsx on the same request-scoped result.
export const getPostDetailPageData = cache(async (source: SocialSource, postId: string) => {
    let post: Post | undefined;
    let unauthorized = false;

    try {
        post = await getCachedPostDetailPageData(source, postId);
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            unauthorized = true;
        } else {
            post = undefined;
        }
    }

    return { post, unauthorized };
});
