import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isZero } from '@dimensiondev/web3/numbers';
import { compact } from 'lodash-es';
import urlcat from 'urlcat';

import { formatFireflyNotification } from '#/helpers/formatFireflyNotification.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { normalizeCast, normalizeUser } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Notification, NotificationResponse } from '#/providers/types/Firefly.js';
import type { Notification as SocialNotification } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

function normalizeNotification(notification: Notification): Notification {
    return {
        ...notification,
        cast: notification.cast ? normalizeCast(notification.cast) : null,
        user: notification.user ? normalizeUser(notification.user) : null,
        users: notification.users?.map(normalizeUser) ?? null,
    };
}

export async function getNotifications(
    indicator?: PageIndicator,
): Promise<Pageable<SocialNotification, PageIndicator>> {
    const profileId = farcasterSessionHolder.sessionRequired.profileId;
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/notifications/new', {
        fid: profileId,
        sourceFid: profileId,
        cursor: indicator?.id && !isZero(indicator.id) ? indicator.id : undefined,
    });
    const response = await fireflySessionHolder.fetch<NotificationResponse>(url);
    const data = resolveFireflyResponseData(response);
    const notifications = compact(
        data.notifications.map((x) => formatFireflyNotification(profileId, normalizeNotification(x))),
    );

    return createPageable(
        notifications,
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
