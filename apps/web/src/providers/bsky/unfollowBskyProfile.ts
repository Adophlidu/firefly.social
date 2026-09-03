import { unfollowBskyProfileViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function unfollowBskyProfile(profileId: string, _signal?: AbortSignal): Promise<boolean> {
    return unfollowBskyProfileViaSocialApi(profileId);
}
