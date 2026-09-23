import type { Response } from '@dimensiondev/types/firefly';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { formatChannelFromFirefly } from '#/providers/farcaster/formatFarcasterChannelFromFirefly.js';
import {
    type ChannelsPageV3,
    normalizeDiscoverChannels,
} from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Channel } from '#/providers/types/Firefly.js';
import type { Channel as SocialChannel } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function discoverChannels(indicator?: PageIndicator): Promise<Pageable<SocialChannel, PageIndicator>> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/trending_channels', {
        size: 20,
        cursor: indicator?.id,
    });
    const response = await fireflySessionHolder.fetch<Response<ChannelsPageV3 | Array<{ channel: Channel }>>>(url);
    const data = resolveFireflyResponseData(response);
    const channels = normalizeDiscoverChannels(data).map(formatChannelFromFirefly);
    const cursor = Array.isArray(data) ? undefined : data.cursor;
    return createPageable(
        channels,
        createIndicator(indicator),
        cursor ? createNextIndicator(indicator, cursor) : undefined,
    );
}
