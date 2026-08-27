import { followLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function followLensProfile(profileId: string): Promise<boolean> {
    return followLensProfileViaSocialApi(profileId);
}
