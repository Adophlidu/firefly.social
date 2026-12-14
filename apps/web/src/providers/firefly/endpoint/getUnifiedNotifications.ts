import { EMPTY_LIST } from '@dimensiondev/constants';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { compact } from 'lodash-es';
import urlcat from 'urlcat';

import { aggregateLikeNotifications } from '#/helpers/aggregateLikeNotifications.js';
import { formatUnifiedNotificationRow } from '#/providers/firefly/formatUnifiedNotificationRow.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { V2NotificationRow, V2NotificationsResponse } from '#/providers/types/Firefly.js';
import type { Notification } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export interface UnifiedNotificationsQueryParams {
    mainTypes: string[];
    subTypes?: string[];
    /** Main types the backend leaves out, so pages are not spent on rows web drops. */
    excludeMainTypes?: string[];
    /**
     * The viewer's Farcaster fid. Required by the backend to return farcaster
     * rows: a query without it gets no farcaster notifications at all.
     */
    fid?: string;
}

/**
 * The v2 unified notification list (`GET /v2/notifications`). Page-based: the
 * next page indicator only exists while `pagination.hasNext` is true — never
 * infer it from the row count, the backend may return short pages.
 */
export async function getUnifiedNotifications(
    params: UnifiedNotificationsQueryParams,
    indicator?: PageIndicator,
): Promise<Pageable<Notification, PageIndicator>> {
    const page = !indicator?.id || indicator.id === '0' ? 1 : Number(indicator.id);
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/notifications', {
        mainTypes: params.mainTypes.join(','),
        ...(params.subTypes?.length ? { subTypes: params.subTypes.join(',') } : {}),
        ...(params.excludeMainTypes?.length ? { excludeMainTypes: params.excludeMainTypes.join(',') } : {}),
        ...(params.fid ? { fid: params.fid } : {}),
        page: Number.isFinite(page) ? page : 1,
        limit: 20,
    });
    const response = await fireflySessionHolder.fetch<V2NotificationsResponse>(url);
    const data = resolveFireflyResponseData(response);

    const notifications = aggregateLikeNotifications(
        compact((data?.notifications ?? EMPTY_LIST).map((row: V2NotificationRow) => formatUnifiedNotificationRow(row))),
    );

    return createPageable(
        notifications,
        createIndicator(indicator),
        data?.pagination?.hasNext
            ? createNextIndicator(indicator, `${(data?.pagination?.page ?? page) + 1}`)
            : undefined,
    );
}
