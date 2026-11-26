import { redirect } from 'next/navigation.js';
import type { ReactNode } from 'react';

import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { developerListFixturesEnabled } from '#/helpers/isProductionDeployment.js';

export async function generateMetadata() {
    return createSiteMetadata('/settings/developer', {
        title: await createPageTitleSSR({ id: 'settings.developer', message: 'Developer' }),
    });
}

export default function Layout({ children }: { children: ReactNode }) {
    if (!developerListFixturesEnabled) redirect('/settings/general');
    return <>{children}</>;
}
