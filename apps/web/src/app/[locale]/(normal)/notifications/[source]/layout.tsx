import { SORTED_NOTIFICATION_TABS } from '@dimensiondev/constants/computed';
import { NotificationTab } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';
import { msg } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { notFound, redirect, RedirectType } from 'next/navigation.js';

import { NoSSR } from '#/components/NoSSR.js';
import { NotificationSettings } from '#/components/Notification/NotificationSettings.js';
import { NotificationTabs } from '#/components/Notification/NotificationTabs.js';
import { SignedIn } from '#/components/SignedIn.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { resolveNotificationTabFromSegment } from '#/helpers/resolveNotificationTab.js';
import { resolveNotificationUrl } from '#/helpers/resolveNotificationUrl.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

// Removed protocol tabs still circulating in old links; they land on the merged list.
const LEGACY_NOTIFICATION_SEGMENTS = ['x', 'bsky', 'twitter'];

export function generateStaticParams() {
    return SORTED_NOTIFICATION_TABS.map((tab) => ({ source: tab }));
}

export async function generateMetadata() {
    return createSiteMetadata('/notifications', {
        title: await createPageTitleSSR(msg`Notifications`),
    });
}

interface Props extends LayoutProps<{ source: string; locale: string }> {}

export default async function Layout(props: Props) {
    const params = await props.params;
    setupLocaleFromParams(params.locale);

    // Locale-prefixed URLs bypass the proxy's legacy redirects, so this layout is
    // the authoritative redirect for removed notification segments.
    if (LEGACY_NOTIFICATION_SEGMENTS.includes(params.source)) {
        redirect(resolveNotificationUrl(NotificationTab.All), RedirectType.replace);
    }

    const tab = resolveNotificationTabFromSegment(params.source);
    if (!tab) notFound();

    return (
        <div className="flex w-full grow flex-col">
            <SignedIn>
                <div className="sticky top-[54px] z-30 flex w-full flex-col bg-primaryBottom md:top-0">
                    <TimelineTitle title={<Trans>Notifications</Trans>} />
                    <div className="flex items-stretch">
                        <NotificationTabs tab={tab} />
                        <div className="flex shrink-0 items-center border-b border-line pr-4">
                            <NotificationSettings tab={tab} />
                        </div>
                    </div>
                </div>
            </SignedIn>
            <div className="flex grow flex-col">
                <NoSSR mode="mounted">{props.children}</NoSSR>
            </div>
        </div>
    );
}
