import type { NotificationSourceInURL } from '@dimensiondev/enums';
import { SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';
import { resolveNotificationSource } from '@dimensiondev/web3/resolvers';
import { msg } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { NoSSR } from '#/components/NoSSR.js';
import { NotificationSettings } from '#/components/Notification/NotificationSettings.js';
import { NotificationTabs } from '#/components/Notification/NotificationTabs.js';
import { SignedIn } from '#/components/SignedIn.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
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
    const notificationSource = resolveNotificationSource(source);

    return (
        <div className="flex w-full grow flex-col">
            <SignedIn>
                <div className="sticky top-[54px] z-30 flex w-full flex-col bg-primaryBottom md:top-0">
                    <TimelineTitle title={<Trans>Notifications</Trans>} />
                    <div className="flex items-stretch">
                        <NotificationTabs source={notificationSource} />
                        <div className="flex shrink-0 items-center border-b border-line pr-4">
                            <NotificationSettings source={notificationSource} />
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
