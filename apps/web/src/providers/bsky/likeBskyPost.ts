import { likeBskyPostViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function likeBskyPost(postId: string): Promise<void> {
    await likeBskyPostViaSocialApi(postId);
}
