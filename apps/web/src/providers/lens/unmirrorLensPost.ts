import { unmirrorLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function unmirrorLensPost(postId: string): Promise<void> {
    await unmirrorLensPostViaSocialApi(postId);
}
