import { Source } from '@dimensiondev/enums';
import { msg } from '@lingui/core/macro';
import type { ReactNode } from 'react';

import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/club', {
        title: await createPageTitleSSR(msg`Club`),
    });
}

// Every /club/* route requires a signed-in user.
export default async function DetailLayout({ children }: { children: ReactNode }) {
    return (
        <LoginRequiredGuard source={Source.Posts} autoPrompt>
            {children}
        </LoginRequiredGuard>
    );
}
