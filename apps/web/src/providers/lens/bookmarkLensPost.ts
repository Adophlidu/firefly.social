import { addLensPostBookmark } from '#/providers/lens/lensPostInteractionApi.js';

export async function bookmarkLensPost(postId: string): Promise<boolean> {
    await addLensPostBookmark(postId);
    return true;
}
