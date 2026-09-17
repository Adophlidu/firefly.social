import { addLensPostReaction } from '#/providers/lens/lensPostInteractionApi.js';

export async function likeLensPost(postId: string): Promise<void> {
    await addLensPostReaction(postId);
}
