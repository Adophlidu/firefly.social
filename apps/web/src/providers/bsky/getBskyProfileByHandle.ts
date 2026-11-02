import { NotFoundError } from '@dimensiondev/utils/error';

import { isValidBskyHandle } from '#/helpers/isValidBskyHandle.js';
import { BskyXrpcError } from '#/providers/bsky/BskyClient.js';
import { convertBskyHandleToDid } from '#/providers/bsky/convertBskyHandleToDid.js';
import { getBskyProfileById } from '#/providers/bsky/getBskyProfileById.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

function isUnresolvedBskyHandleError(error: unknown) {
    if (!(error instanceof Error)) return false;
    // ATProto resolveHandle: status 400, message "Unable to resolve handle".
    if (error instanceof BskyXrpcError && /unable to resolve handle/i.test(error.message)) return true;
    return error.name === 'BskyXrpcError' && /unable to resolve handle/i.test(error.message);
}

export async function getBskyProfileByHandle(handle: string): Promise<Profile> {
    if (!handle.startsWith('did:') && !isValidBskyHandle(handle)) {
        throw new NotFoundError(`The bsky profile not found with handle: ${handle}`);
    }
    try {
        const did = await convertBskyHandleToDid(handle);
        return await getBskyProfileById(did || handle);
    } catch (error) {
        if (isUnresolvedBskyHandleError(error)) {
            throw new NotFoundError(`The bsky profile not found with handle: ${handle}`);
        }
        throw error;
    }
}
