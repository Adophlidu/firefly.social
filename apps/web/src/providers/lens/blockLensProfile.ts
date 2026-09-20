import { blockLensAccount } from '#/providers/lens/lensProfileActionApi.js';

export async function blockLensProfile(profileId: string): Promise<boolean> {
    await blockLensAccount(profileId);
    return true;
}
