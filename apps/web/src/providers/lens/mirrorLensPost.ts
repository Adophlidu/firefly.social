import { repostLensPostDirect } from '#/providers/lens/lensPostActionApi.js';

export async function mirrorLensPost(postId: string): Promise<string> {
    return repostLensPostDirect(postId);
}
