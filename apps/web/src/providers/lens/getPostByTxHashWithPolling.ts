import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';

import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { fetchLensPost } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

async function getPostByTxHash(txHash: string): Promise<Post> {
    const result = await fetchLensPost({ txHash });
    if (!result) throw new InvalidResultError();
    return formatLensPostV3(result);
}

export async function getPostByTxHashWithPolling(txHash: string): Promise<Post> {
    return retry(() => getPostByTxHash(txHash));
}
