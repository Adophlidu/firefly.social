import { blockBskyProfileViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function blockBskyProfile(profileId: string): Promise<boolean> {
    return blockBskyProfileViaSocialApi(profileId);
}
