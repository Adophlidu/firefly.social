import type { Channel } from '#/providers/types/SocialMedia.js';
import { useJoinedChannelStore } from '#/store/useJoinedChannelStore.js';

interface EnsureGroupMembershipOperations {
    getChannel: (groupAddress: string, profileId: string) => Promise<Channel>;
    join: (channel: Channel) => Promise<boolean>;
}

/**
 * Silently ensure `profileId` is a member of `groupAddress` before publishing into a
 * group-gated feed, using the optimistic `useJoinedChannelStore` as a fast path.
 *
 * If the join itself throws, the error propagates so the caller surfaces it
 * (silent = no success toast, not hidden errors).
 */
export async function ensureGroupMembership(
    profileId: string,
    groupAddress: string,
    { getChannel, join }: EnsureGroupMembershipOperations,
): Promise<void> {
    const store = useJoinedChannelStore.getState();
    if (store.hasJoined(profileId, groupAddress)) return; // optimistic fast path

    const channel = await getChannel(groupAddress, profileId);
    if (channel.isMember) {
        store.markJoined(profileId, groupAddress);
        return;
    }

    await join(channel); // silent
    store.markJoined(profileId, groupAddress);
}
