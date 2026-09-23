import { formatFireflyAccountProfileFromFireflyConnections } from '#/helpers/formatFireflyAccountProfileFromFireflyConnections.js';
import type { FireflyConnection } from '#/providers/types/Firefly.js';

/**
 * A Firefly account counts as created once its connection carries both a display name and an
 * avatar; either one alone is an unfinished signup that still needs the profile form. The
 * signup flow and the account check query both go through here so they cannot disagree.
 */
export function hasFireflyAccount(connections: FireflyConnection[]): boolean {
    const profile = formatFireflyAccountProfileFromFireflyConnections(connections, false);
    return !!profile?.displayName && !!profile.avatar;
}
