import { upvoteLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function upvoteLensPost(postId: string): Promise<void> {
    await upvoteLensPostViaSocialApi(postId);
}
