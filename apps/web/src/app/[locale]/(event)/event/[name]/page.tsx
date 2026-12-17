import { ActivityStatus } from '@dimensiondev/enums';
import type { LayoutProps, SearchProps } from '@dimensiondev/types';
import type { Metadata } from 'next';
import { cacheLife } from 'next/cache.js';
import { notFound } from 'next/navigation.js';

import { ActivityHeader } from '#/components/Activity/ActivityHeader.js';
import { RoutedActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';
import { dynamic } from '#/esm/dynamic.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { isActivityOfflineExpired } from '#/helpers/isActivityOfflineExpired.js';
import { resolveActivityIframeSrc } from '#/helpers/normalizeActivityUrl.js';
import { withWrappedReviewUid } from '#/helpers/withWrappedReviewUid.js';
import { readWrappedReviewUid } from '#/helpers/wrapped2026Og.js';
import { createEventMetadataFromActivity } from '#/providers/firefly/metadata/createEventMetadataFromActivity.js';
import { getEventPageData } from '#/providers/firefly/metadata/getEventPageData.js';
import { withWrapped2026OgImage } from '#/providers/firefly/metadata/withWrapped2026OgImage.js';

const ActivityNavigationBar = dynamic(
    () => import('#/components/Activity/ActivityNavigationBar.js').then((m) => m.ActivityNavigationBar),
    { ssr: false },
);
const ActivityTasks = dynamic(
    () => import('#/components/Activity/ActivityTasks/index.js').then((m) => m.ActivityTasks),
    { ssr: false },
);
const ActivityEndedDialog = dynamic(
    () => import('#/components/Activity/ActivityEndedDialog.js').then((m) => m.ActivityEndedDialog),
    { ssr: false },
);

interface Props
    extends LayoutProps<{ name: string }>, SearchProps<{ uid?: string | string[]; sid?: string | string[] }> {}

async function getCachedEventPageData(name: string) {
    'use cache';
    cacheLife({ revalidate: 300 });
    return getEventPageData(name);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const [{ name }, searchParams] = await Promise.all([props.params, props.searchParams]);
    const pathname = `/event/${name}`;
    const data = await getCachedEventPageData(name);
    const metadata = data ? createEventMetadataFromActivity(data, name, pathname) : createSiteMetadata(pathname);

    return withWrapped2026OgImage(metadata, name, readWrappedReviewUid(searchParams.uid, searchParams.sid));
}

export default async function Page(props: Props) {
    const [{ name }, searchParams] = await Promise.all([props.params, props.searchParams]);
    const data = await getCachedEventPageData(name);
    if (!data) notFound();

    // Campaign activities embed their configured content fullscreen — the
    // dynamic counterpart of the hardcoded /event/ti2026-style modal pages.
    // Offline gating wins: past offline_time the ended dialog shows instead.
    const offlineExpired = data.status === ActivityStatus.Ended && isActivityOfflineExpired(data);
    const iframeSrc = offlineExpired ? null : resolveActivityIframeSrc(data);
    if (iframeSrc) {
        // apps/campaigns pages paint their own background, so they skip the white loading surface.
        const dark = iframeSrc.startsWith('/campaigns-iframe/');
        return (
            <RoutedActivityIframeModal
                dark={dark}
                src={withWrappedReviewUid(iframeSrc, name, searchParams.sid)}
                title={data.title}
            />
        );
    }

    return (
        <div className="flex min-h-svh w-full flex-1 flex-col">
            <ActivityNavigationBar>{data.title}</ActivityNavigationBar>
            <ActivityHeader data={data} />
            <ActivityTasks data={data} name={name} />
            {data.status === ActivityStatus.Ended && isActivityOfflineExpired(data) ? (
                <ActivityEndedDialog data={data} />
            ) : null}
        </div>
    );
}
