import { unmuteLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function unmuteLensProfile(profileId: string) {
    return unmuteLensProfileViaSocialApi(profileId);
}
