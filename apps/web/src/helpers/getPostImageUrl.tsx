import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

import type { Post } from '#/providers/types/SocialMedia.js';

export function getPostImageUrl({ source, postId, slug }: Post, index: number, isPostPage?: boolean) {
    return urlcat('/post/:source/:id/photos/:index', {
        source: resolveSourceInUrl(source),
        id: slug || postId,
        index,
        hiddenTabs: isPostPage ? isPostPage : undefined,
    });
}
