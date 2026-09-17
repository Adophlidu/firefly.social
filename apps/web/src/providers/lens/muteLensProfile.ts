import { muteLensAccount } from '#/providers/lens/lensProfileActionApi.js';

export async function muteLensProfile(profileId: string) {
    await muteLensAccount(profileId);
    return true;
}
