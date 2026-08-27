import { unblockLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function unblockLensProfile(profileId: string) {
    return unblockLensProfileViaSocialApi(profileId);
}
