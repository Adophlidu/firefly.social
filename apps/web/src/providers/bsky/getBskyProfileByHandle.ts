import { NotFoundError } from '@dimensiondev/utils/error';

import { isValidBskyHandle } from '#/helpers/isValidBskyHandle.js';
import { convertBskyHandleToDid } from '#/providers/bsky/convertBskyHandleToDid.js';
import { getBskyProfileById } from '#/providers/bsky/getBskyProfileById.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getBskyProfileByHandle(handle: string): Promise<Profile> {
    if (!handle.startsWith('did:') && !isValidBskyHandle(handle)) {
        throw new NotFoundError(`The bsky profile not found with handle: ${handle}`);
    }
    const did = await convertBskyHandleToDid(handle);
    return getBskyProfileById(did || handle);
}
