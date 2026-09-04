import { unmuteBskyProfileViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function unmuteBskyProfile(profileId: string): Promise<boolean> {
    return unmuteBskyProfileViaSocialApi(profileId);
}
