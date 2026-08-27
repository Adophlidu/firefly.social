import { unvoteLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function unvoteLensPost(postId: string): Promise<void> {
    await unvoteLensPostViaSocialApi(postId);
}
