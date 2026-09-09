import type { NotificationSource } from '@dimensiondev/enums';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers';
import urlcat from 'urlcat';

export function resolveNotificationUrl(source: NotificationSource) {
    return urlcat(`/notifications/:source`, {
        source: resolveSourceInUrl(source),
    });
}
