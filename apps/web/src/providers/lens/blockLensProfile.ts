import { blockLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function blockLensProfile(profileId: string) {
    return blockLensProfileViaSocialApi(profileId);
}
