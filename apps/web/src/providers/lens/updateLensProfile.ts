import { updateLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';
import type { ProfileEditable } from '#/providers/types/SocialMedia.js';

export async function updateLensProfile(profile: ProfileEditable): Promise<boolean> {
    return updateLensProfileViaSocialApi(profile);
}
