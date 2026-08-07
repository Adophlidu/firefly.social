import { ensureGroupMembership } from '#/providers/base/ensureGroupMembership.js';
import { joinFireflyLensChannel } from '#/providers/firefly-lens/joinFireflyLensChannel.js';
import { getLensChannelById } from '#/providers/lens/getLensChannelById.js';

/**
 * Mirrors `ensureLensGroupMembership.ts` — silently ensures the Firefly Social
 * Account (not whatever the user's own Lens account is) is a member of
 * `groupAddress` before it publishes into a group-gated feed.
 * `getLensChannelById` is a public read shared with the native Lens flow —
 * only the join mutation needs the Firefly Social Account's own session.
 */
export async function ensureFireflyLensGroupMembership(profileId: string, groupAddress: string) {
    return ensureGroupMembership(profileId, groupAddress, {
        getChannel: (groupAddress, profileId) => getLensChannelById(groupAddress, undefined, profileId),
        join: (channel) => joinFireflyLensChannel(channel),
    });
}
