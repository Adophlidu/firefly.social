import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';
import { TID } from '#/providers/bsky/TID.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function joinBskyChannel(channel: Channel, signal?: AbortSignal): Promise<boolean> {
    signal?.throwIfAborted();
    const response = await bskySessionHolder.agent.updateSavedFeeds(
        (items) => [
            ...items,
            {
                id: TID.next().toString(),
                pinned: false,
                type: 'feed',
                value: channel.url,
            },
        ],
        { signal },
    );

    return response !== false && response.some((x) => x.value === channel.url);
}
