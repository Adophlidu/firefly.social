import { Source } from '@dimensiondev/enums';
import type { FireflyProfile } from '@dimensiondev/types/firefly';

/**
 * The handle to build a profile URL from a Firefly API profile. Lens uses the identity id:
 * the local name for `lens/` accounts, the address for custom-namespace accounts
 * (see `resolveFireflyLensProfileId`), whose local name alone would open the global account.
 */
export function getFireflyProfileHandle(profile: Pick<FireflyProfile, 'identity' | 'displayName'>) {
    return profile.identity.source === Source.Lens ? profile.identity.id : profile.displayName;
}
