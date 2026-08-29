import type { NotificationSourceInURL } from '@dimensiondev/enums';
import { SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';
import { msg } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { NoSSR } from '#/components/NoSSR.js';
import { NotificationSettings } from '#/components/Notification/NotificationSettings.js';
import { NotificationTabs } from '#/components/Notification/NotificationTabs.js';
import { SignedIn } from '#/components/SignedIn.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { resolveNotificationSource } from '#/helpers/resolveSourceInUrl.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

const NOTIFICATION_SOURCE_PARAMS: string[] = [
    SourceInURL.Notifications,
    SourceInURL.X,
    SourceInURL.Lens,
    SourceInURL.Farcaster,
    SourceInURL.Bsky,
];

export function generateStaticParams() {
    return NOTIFICATION_SOURCE_PARAMS.map((source) => ({ source }));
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

    const source = params.source as NotificationSourceInURL;

    return (
        <div className="flex w-full grow flex-col">
            <SignedIn>
                <div className="sticky top-[54px] z-30 flex w-full flex-col bg-primaryBottom md:top-0">
                    <TimelineTitle title={<Trans>Notifications</Trans>} />
                    <div className="flex items-center justify-between px-4">
                        <NotificationTabs source={resolveNotificationSource(source)} />
                        <NotificationSettings source={resolveNotificationSource(source)} />
                    </div>
                </div>
            </SignedIn>
            <div className="flex grow flex-col">
                <NoSSR mode="mounted">{props.children}</NoSSR>
            </div>
        </div>
    );
}
