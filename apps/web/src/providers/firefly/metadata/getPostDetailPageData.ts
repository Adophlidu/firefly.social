import type { SocialSource } from '@dimensiondev/enums';
import { UnauthorizedError } from '@dimensiondev/utils/error';
import { cacheLife } from 'next/cache.js';
import { cache } from 'react';

import { compactPostForPageTransfer } from '#/helpers/compactPostForPageTransfer.js';
import { hasTweetUnavailableError } from '#/helpers/hasTweetUnavailableError.js';
import { withServerDeadline } from '#/helpers/withDeadline.js';
import { logger } from '#/libs/Logger.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { getPostById } from '#/services/getPostById.js';

async function getCachedPostDetailPageData(source: SocialSource, postId: string) {
    'use cache';
    cacheLife({ revalidate: 300 });

    const post = await getPostById(source, postId);
    return compactPostForPageTransfer(post);
}

// React `cache()` keeps generateMetadata and page.tsx on the same request-scoped result.
//
// `unauthorized` doubles as "resolve on the client": it is set for a real
// UnauthorizedError AND for a server-side deadline miss, so the page renders
// `PageDetail` with `initialPost=null` (client-side fetch) instead of stalling
// the first byte on a slow upstream (FW-8112). An unavailable tweet (e.g. from a
// protected account) is resolved on the client too: the server has no viewer
// session, while a viewer who follows the author can read it with theirs (FW-8330).
export const getPostDetailPageData = cache(async (source: SocialSource, postId: string) => {
    let post: Post | undefined;
    let unauthorized = false;

    try {
        const result = await withServerDeadline(() => getCachedPostDetailPageData(source, postId));
        if (result.done) post = result.value;
        else {
            unauthorized = true;
            logger.warn('[ssr-deadline] post detail fetch timed out', { source, postId });
        }
    } catch (error) {
        if (error instanceof UnauthorizedError || hasTweetUnavailableError(error)) {
            unauthorized = true;
        } else {
            post = undefined;
        }
    }

    return { post, unauthorized };
});
