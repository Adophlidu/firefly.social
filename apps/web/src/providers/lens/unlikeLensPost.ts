import { undoLensPostReaction } from '#/providers/lens/lensPostInteractionApi.js';

export async function unlikeLensPost(postId: string): Promise<void> {
    await undoLensPostReaction(postId);
}
