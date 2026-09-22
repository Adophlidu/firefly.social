'use client';

import { NotificationTab } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { Loading } from '@dimensiondev/ui/Loading';
import { use } from 'react';

import { FireflyNotifications } from '#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/FireflyNotifications.js';
import { SocialNotifications } from '#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/SocialNotifications.js';
import { resolveNotificationTabFromSegment } from '#/helpers/resolveNotificationTab.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';

interface Props extends LayoutProps<{ source: string }> {}

export default function Page(props: Props) {
    const params = use(props.params);
    const syncing = useAsyncStatusAll();

    if (syncing) {
        return <Loading />;
    }

    const tab = resolveNotificationTabFromSegment(params.source);
    // Unknown segments never render: the layout redirects or 404s them first.
    if (!tab) return null;

    if (tab === NotificationTab.Lens || tab === NotificationTab.Farcaster) {
        return <SocialNotifications tab={tab} />;
    }

    return <FireflyNotifications tab={tab} />;
}
