import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function leaveBskyChannel(channel: Channel, signal?: AbortSignal): Promise<boolean> {
    const result = await bskySessionHolder.agent.updateSavedFeeds(
        (feeds) =>
            feeds.some((feed) => feed.value === channel.url)
                ? feeds.filter((feed) => feed.value !== channel.url)
                : false,
        { signal },
    );
    return result !== false;
}
