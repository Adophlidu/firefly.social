import { muteBskyProfileViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function muteBskyProfile(profileId: string): Promise<boolean> {
    return muteBskyProfileViaSocialApi(profileId);
}
