import { followLensAccount } from '#/providers/lens/lensProfileActionApi.js';

export async function followLensProfile(profileId: string): Promise<boolean> {
    await followLensAccount(profileId);
    return true;
}
