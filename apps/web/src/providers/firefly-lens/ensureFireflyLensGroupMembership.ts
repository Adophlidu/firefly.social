import { joinFireflyLensChannel } from '@/providers/firefly-lens/joinFireflyLensChannel.js';
import { getLensChannelById } from '@/providers/lens/getLensChannelById.js';
import { useJoinedChannelStore } from '@/store/useJoinedChannelStore.js';

/**
 * Mirrors `ensureLensGroupMembership.ts` — silently ensures the Firefly Social
 * Account (not whatever the user's own Lens account is) is a member of
 * `groupAddress` before it publishes into a group-gated feed (FW-7895).
 * `getLensChannelById` is a public read shared with the native Lens flow —
 * only the join mutation needs the Firefly Social Account's own session.
 */
export async function ensureFireflyLensGroupMembership(profileId: string, groupAddress: string) {
    const store = useJoinedChannelStore.getState();
    if (store.hasJoined(profileId, groupAddress)) return; // optimistic fast path

    const channel = await getLensChannelById(groupAddress, undefined, profileId);
    if (channel.isMember) {
        store.markJoined(profileId, groupAddress);
        return;
    }

    await joinFireflyLensChannel(channel); // silent
    store.markJoined(profileId, groupAddress);
}
