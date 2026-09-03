import { followBskyProfileViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function followBskyProfile(profileId: string): Promise<boolean> {
    return followBskyProfileViaSocialApi(profileId);
}
