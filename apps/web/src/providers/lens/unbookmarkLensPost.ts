import { unbookmarkLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function unbookmarkLensPost(postId: string): Promise<boolean> {
    return unbookmarkLensPostViaSocialApi(postId);
}
