'use client';

import type { NotificationSource, SourceInURL } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { Loading } from '@dimensiondev/ui/Loading';
import { use } from 'react';

import { FireflyNotifications } from '#/app/[locale]/(normal)/notifications/[source]/pages/FireflyNotifications.js';
import { SocialNotifications } from '#/app/[locale]/(normal)/notifications/[source]/pages/SocialNotifications.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveSource } from '#/helpers/resolveSource.js';
import { useAsyncStatus, useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';

interface Props extends LayoutProps<{ source: SourceInURL }> {}

export default function Page(props: Props) {
    const params = use(props.params);
    const source = resolveSource(params.source) as NotificationSource;
    const isUnified = source === Source.Notifications;

    // The unified tab aggregates every source, so it still waits on all of them.
    // A single-source tab must only wait on its own session — a Lens/X/Bsky
    // resync should not blank (and remount) the Farcaster list mid-scroll.
    const syncingAll = useAsyncStatusAll();
    const syncingSource = useAsyncStatus(narrowToSocialSource(source));
    const syncing = isUnified ? syncingAll : syncingSource;

    if (syncing) {
        return <Loading />;
    }

    if (isUnified) {
        return <FireflyNotifications />;
    }

    return <SocialNotifications source={source} />;
}
