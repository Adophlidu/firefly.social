import { actLensPostDirect } from '#/providers/lens/lensPostActionApi.js';

export async function actLensPost(postId: string) {
    await actLensPostDirect(postId);
}
