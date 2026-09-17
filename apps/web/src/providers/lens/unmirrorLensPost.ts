import { undoRepostLensPostDirect } from '#/providers/lens/lensPostActionApi.js';

export async function unmirrorLensPost(postId: string): Promise<void> {
    await undoRepostLensPostDirect(postId);
}
