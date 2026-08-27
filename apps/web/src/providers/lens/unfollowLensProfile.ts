import { unfollowLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function unfollowLensProfile(profileId: string): Promise<boolean> {
    return unfollowLensProfileViaSocialApi(profileId);
}
