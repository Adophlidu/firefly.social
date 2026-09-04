import { deleteBskyPostViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function deleteBskyPost(postId: string): Promise<boolean> {
    return deleteBskyPostViaSocialApi(postId);
}
