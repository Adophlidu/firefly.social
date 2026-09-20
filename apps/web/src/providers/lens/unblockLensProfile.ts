import { unblockLensAccount } from '#/providers/lens/lensProfileActionApi.js';

export async function unblockLensProfile(profileId: string): Promise<boolean> {
    await unblockLensAccount(profileId);
    return true;
}
