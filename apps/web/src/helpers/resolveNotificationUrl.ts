import type { NotificationTab } from '@dimensiondev/enums';
import urlcat from 'urlcat';

export function resolveNotificationUrl(tab: NotificationTab) {
    // Tab values are the URL segments under /notifications/.
    return urlcat('/notifications/:source', { source: tab });
}
