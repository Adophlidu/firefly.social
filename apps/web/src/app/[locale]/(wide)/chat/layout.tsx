import { msg } from '@lingui/core/macro';
import type { ReactNode } from 'react';

import { ChatAccessGate } from '#/components/ChatAccessGate.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

// "Firefly AI" already carries the site name, so no " • Firefly" suffix.
export async function generateMetadata() {
    return createSiteMetadata('/chat', {
        title: await createPageTitleSSR(msg`Firefly AI`, { withSiteName: false }),
    });
}

export default function Layout({ children }: { children: ReactNode }) {
    return <ChatAccessGate>{children}</ChatAccessGate>;
}
