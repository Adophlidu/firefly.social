import { msg } from '@lingui/core/macro';
import type { ReactNode } from 'react';

import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/settings/privacy-and-security', {
        title: await createPageTitleSSR(msg`Privacy and security`),
    });
}

export default async function Layout({ children }: { children: ReactNode }) {
    return <>{children}</>;
}
