import { unmirrorBskyPostViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function unmirrorBskyPost(postId: string, _authorId?: number, _signal?: AbortSignal): Promise<void> {
    await unmirrorBskyPostViaSocialApi(postId);
}
