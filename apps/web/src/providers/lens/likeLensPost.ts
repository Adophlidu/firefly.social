import { likeLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function likeLensPost(postId: string): Promise<void> {
    await likeLensPostViaSocialApi(postId);
}
