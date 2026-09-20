import { addLensPostBookmark } from '#/providers/lens/lensPostInteractionApi.js';

export async function collectLensPost(postId: string): Promise<void> {
    await addLensPostBookmark(postId);
}
