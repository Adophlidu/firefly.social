import { deleteLensPostDirect } from '#/providers/lens/lensPostActionApi.js';

export async function deleteLensPost(postId: string): Promise<boolean> {
    await deleteLensPostDirect(postId);
    return true;
}
