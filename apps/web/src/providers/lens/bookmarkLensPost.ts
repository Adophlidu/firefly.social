import { bookmarkLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function bookmarkLensPost(postId: string): Promise<boolean> {
    return bookmarkLensPostViaSocialApi(postId);
}
