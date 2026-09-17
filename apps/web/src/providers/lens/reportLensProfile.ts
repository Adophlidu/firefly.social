import { reportLensAccount } from '#/providers/lens/lensProfileActionApi.js';

export async function reportLensProfile(profileId: string) {
    await reportLensAccount(profileId);
    return true;
}
