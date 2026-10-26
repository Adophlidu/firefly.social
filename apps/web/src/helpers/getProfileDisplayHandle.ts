import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

/**
 * The handle to show after `@`. A Lens custom-namespace account shows its full handle
 * (`smol_universe_test/foo`), so it can't pass for the global `lens/foo` account.
 */
export function getProfileDisplayHandle(profile: Pick<Profile, 'handle' | 'fullHandle' | 'namespace'>) {
    return isCustomLensNamespace(profile.namespace) && profile.fullHandle ? profile.fullHandle : profile.handle;
}
