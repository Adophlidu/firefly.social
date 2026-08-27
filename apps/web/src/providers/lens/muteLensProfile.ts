import { muteLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function muteLensProfile(profileId: string) {
    return muteLensProfileViaSocialApi(profileId);
}
