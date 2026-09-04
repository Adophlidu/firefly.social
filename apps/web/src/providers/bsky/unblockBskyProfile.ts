import { unblockBskyProfileViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function unblockBskyProfile(profileId: string): Promise<boolean> {
    return unblockBskyProfileViaSocialApi(profileId);
}
