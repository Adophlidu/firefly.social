import { msg } from '@lingui/core/macro';
import type { PropsWithChildren } from 'react';

import { TimelineInlineCompose } from '#/components/Compose/TimelineInlineCompose.js';
import { HomeTabs } from '#/components/HomeTab/index.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/', {
        title: await createPageTitleSSR(msg`Home`),
    });
}

export default async function Layout({ children }: PropsWithChildren) {
    // Keep the shared tabs in the server-rendered shell. Each route owns its
    // Suspense/data boundary, so a hard refresh never falls back to a generic
    // client-only Home state while the selected feed is restoring.
    return (
        <div className="flex w-full flex-col">
            <HomeTabs />
            <TimelineInlineCompose />
            {children}
        </div>
    );
}
