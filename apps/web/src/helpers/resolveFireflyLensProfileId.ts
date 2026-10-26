import type { LensV3Profile } from '@dimensiondev/types/firefly';

/**
 * The Firefly identity id of a Lens profile returned by the Firefly API. Global (`lens/`)
 * accounts are identified by local name; a custom-namespace account by its address, since the
 * API only reports the namespace name and a bare local name would resolve the global account.
 */
export function resolveFireflyLensProfileId(profile: Pick<LensV3Profile, 'id' | 'nameSpace' | 'localName'>) {
    return !profile.nameSpace || profile.nameSpace === 'lens' ? profile.localName : profile.id;
}
