import { unfollowLensAccount } from '#/providers/lens/lensProfileActionApi.js';

export async function unfollowLensProfile(profileId: string): Promise<boolean> {
    await unfollowLensAccount(profileId);
    return true;
}
