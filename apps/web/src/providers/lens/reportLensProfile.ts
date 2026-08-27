import { reportLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function reportLensProfile(profileId: string) {
    return reportLensProfileViaSocialApi(profileId);
}
