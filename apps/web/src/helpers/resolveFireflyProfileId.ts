import { Source } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { UnreachableError } from '@dimensiondev/utils/error';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';
import { logger } from '#/libs/Logger.js';
import { getAllPlatformProfileFromFirefly } from '#/providers/firefly/endpoint/getAllPlatformProfileFromFirefly.js';
import type { ProfileLike } from '#/providers/types/SocialMedia.js';

export function resolveFireflyProfileId(profile: ProfileLike | null) {
    if (!profile) return;

    switch (profile.source) {
        case Source.Farcaster:
            return profile.profileId;
        case Source.Lens:
            // a custom-namespace local name would resolve the global account; lowercase like the Firefly API
            // returns it (see resolveFireflyLensProfileId)
            return isCustomLensNamespace(profile.namespace) ? profile.profileId.toLowerCase() : profile.handle;
        case Source.Twitter:
            return profile.profileId;
        case Source.Bsky:
            return profile.handle;
        default:
            safeUnreachable(profile.source);
            throw new UnreachableError('source', profile.source);
    }
}

export function resolveFireflyIdentity(profile: ProfileLike | null): FireflyIdentity | null {
    if (!profile) return null;

    const profileId = resolveFireflyProfileId(profile);
    if (!profileId) return null;

    return {
        id: profileId,
        source: profile.source,
    };
}

export function resolveCurrentFireflyAccountId() {
    const profile =
        getCurrentProfileFromStorage(Source.Lens) ||
        getCurrentProfileFromStorage(Source.Farcaster) ||
        getCurrentProfileFromStorage(Source.Twitter);

    const identity = resolveFireflyIdentity(profile);
    if (!identity) return;

    return resolveFireflyAccountId(identity);
}

export async function resolveFireflyAccountId(identity: FireflyIdentity | null) {
    if (!identity) return;

    try {
        const all = await getAllPlatformProfileFromFirefly(identity, false);
        return all.fireflyAccountId;
    } catch (error) {
        logger.error('[resolveFireflyAccountId] Error fetching Firefly account ID:', error);
        return;
    }
}
