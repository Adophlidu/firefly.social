import { unmuteLensAccount } from '#/providers/lens/lensProfileActionApi.js';

export async function unmuteLensProfile(profileId: string) {
    await unmuteLensAccount(profileId);
    return true;
}
