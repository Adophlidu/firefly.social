import { msg } from '@lingui/core/macro';

import { EventLayoutBody } from '#/app/[locale]/(event)/EventLayoutBody.js';
import { AppShell } from '#/components/AppShell.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setupLocaleFromParams(locale);

    return createSiteMetadata('/events', {
        title: await createPageTitleSSR(msg`Exclusive Events`),
    });
}

export default function Layout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
    // EventLayoutBody renders its own navigation sidebar because it also
    // hides it for the Farcaster frame agent.
    return (
        <AppShell sidebar={false}>
            <EventLayoutBody>
                {children}
                {modal}
            </EventLayoutBody>
        </AppShell>
    );
}
