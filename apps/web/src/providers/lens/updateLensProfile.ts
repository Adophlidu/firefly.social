import { updateLensAccountMetadata } from '#/providers/lens/lensAccountMetadataApi.js';
import type { ProfileEditable } from '#/providers/types/SocialMedia.js';

export async function updateLensProfile(profile: ProfileEditable): Promise<boolean> {
    await updateLensAccountMetadata(profile);
    return true;
}
