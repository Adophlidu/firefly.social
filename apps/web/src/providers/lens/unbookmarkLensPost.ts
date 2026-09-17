import { undoLensPostBookmark } from '#/providers/lens/lensPostInteractionApi.js';

export async function unbookmarkLensPost(postId: string): Promise<boolean> {
    await undoLensPostBookmark(postId);
    return true;
}
