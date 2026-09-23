import type { Response } from '@dimensiondev/types/firefly';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isZero } from '@dimensiondev/web3/numbers';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { formatChannelFromFirefly } from '#/providers/farcaster/formatFarcasterChannelFromFirefly.js';
import {
    type ChannelsPageV3,
    normalizeChannelsPage,
} from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import type { Channel } from '#/providers/types/Firefly.js';
import type { Channel as SocialChannel } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function getChannelsByProfileId(
    profileId: string,
    indicator?: PageIndicator,
): Promise<Pageable<SocialChannel, PageIndicator>> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/active_channels', {
        fid: profileId,
        size: indicator?.size,
        cursor: indicator?.id && !isZero(indicator.id) ? indicator.id : undefined,
    });
    const response = await fetchJson<Response<ChannelsPageV3 | Channel[]>>(url);
    const { channels, cursor } = normalizeChannelsPage(resolveFireflyResponseData(response));
    return createPageable(
        channels.map(formatChannelFromFirefly),
        createIndicator(indicator),
        cursor ? createNextIndicator(indicator, cursor) : undefined,
    );
}
