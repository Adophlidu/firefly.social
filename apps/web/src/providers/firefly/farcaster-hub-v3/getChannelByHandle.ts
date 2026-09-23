import { NotFoundError } from '@dimensiondev/utils/error';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { formatBriefChannelFromFirefly } from '#/providers/farcaster/formatFarcasterChannelFromFirefly.js';
import { normalizeChannelBrief } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { ChannelResponse } from '#/providers/types/Firefly.js';
import type { Channel } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function getChannelByHandle(channelHandle: string): Promise<Channel> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/channel_v2', {
        channelHandle,
    });
    const response = await fireflySessionHolder.fetch<ChannelResponse>(url);
    const data = resolveFireflyResponseData(response);
    if (!data.channel) {
        throw new NotFoundError(`Farcaster channel not found with handle=${channelHandle}.`);
    }
    return formatBriefChannelFromFirefly(normalizeChannelBrief(data.channel), data.blocked);
}
