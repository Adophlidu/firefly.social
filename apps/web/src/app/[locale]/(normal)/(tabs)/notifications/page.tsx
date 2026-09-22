import { NotificationTab } from '@dimensiondev/enums';
import { redirect, RedirectType } from 'next/navigation.js';

import { resolveNotificationUrl } from '#/helpers/resolveNotificationUrl.js';

export default function Page() {
    redirect(resolveNotificationUrl(NotificationTab.All), RedirectType.replace);
}
