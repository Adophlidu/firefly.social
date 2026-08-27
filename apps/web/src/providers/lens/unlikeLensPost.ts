import { unlikeLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function unlikeLensPost(postId: string): Promise<void> {
    await unlikeLensPostViaSocialApi(postId);
}
