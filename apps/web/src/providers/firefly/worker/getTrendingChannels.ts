import { uiWorker } from '@dimensiondev/workers-client';
import type { SuggestedChannel } from '@dimensiondev/workers-ui';

import { formatSuggestedChannel } from '#/helpers/formatSuggestedChannel.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function getTrendingChannels(seed: string): Promise<Channel[]> {
    const res = await uiWorker.ui['suggested-channels'].$get({ query: { seed } });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success) return [];
    return (json.data as SuggestedChannel[]).map(formatSuggestedChannel);
}
