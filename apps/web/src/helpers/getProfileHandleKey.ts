import { Source } from '@dimensiondev/enums';

import { formatLensRouteId } from '#/helpers/lensRouteId.js';
import type { ProfileLike } from '#/providers/types/SocialMedia.js';

/**
 * The handle part of a `['profile', source, handle]` query key. A Lens custom-namespace account
 * shares its local name with a different global account, so it is keyed by route id instead.
 */
export function getProfileHandleKey(profile: Pick<ProfileLike, 'source' | 'handle' | 'namespace'>) {
    return profile.source === Source.Lens ? formatLensRouteId(profile.handle, profile.namespace) : profile.handle;
}
