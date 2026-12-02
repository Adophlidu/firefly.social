import { formatFireflyAccountProfileFromFireflyConnections } from '#/helpers/formatFireflyAccountProfileFromFireflyConnections.js';
import type { FireflyConnection } from '#/providers/types/Firefly.js';

/**
 * A Firefly account counts as created once its connection carries a display name; without one the
 * signup is unfinished and still needs the profile form. The avatar is not required while S3
 * avatar uploads are unreliable. The signup flow and the account check query both go through here
 * so they cannot disagree.
 */
export function hasFireflyAccount(connections: FireflyConnection[]): boolean {
    const profile = formatFireflyAccountProfileFromFireflyConnections(connections, false);
    return !!profile?.displayName;
}
