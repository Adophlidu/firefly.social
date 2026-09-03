import { unlikeBskyPostViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function unlikeBskyPost(postId: string, _signal?: AbortSignal): Promise<void> {
    await unlikeBskyPostViaSocialApi(postId);
}
