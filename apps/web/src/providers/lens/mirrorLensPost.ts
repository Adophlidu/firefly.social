import { mirrorLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function mirrorLensPost(postId: string): Promise<string> {
    return mirrorLensPostViaSocialApi(postId);
}
