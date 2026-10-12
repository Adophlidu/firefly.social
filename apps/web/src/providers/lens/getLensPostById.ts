import { NotFoundError } from '@dimensiondev/utils/error';

import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { fetchLensPost } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function getLensPostById(postId: string, isLegacy = false): Promise<Post> {
    const result = await fetchLensPost(isLegacy ? { legacyId: postId } : { post: postId });
    if (!result) throw new NotFoundError('No post found');

    return formatLensPostV3(result);
}
