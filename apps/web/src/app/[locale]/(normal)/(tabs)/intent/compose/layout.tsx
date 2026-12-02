import { DEFAULT_SOCIAL_SOURCE, DISCOVER_SOURCES } from '@dimensiondev/constants/computed';
import { msg } from '@lingui/core/macro';
import type { PropsWithChildren } from 'react';

import { SourceTabs } from '#/components/SourceTabs/index.js';
import { SourceTab } from '#/components/SourceTabs/SourceTab.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { resolveDiscoverUrl } from '#/helpers/resolveDiscoverUrl.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';

export async function generateMetadata() {
    return createSiteMetadata('/intent/compose', {
        title: await createPageTitleSSR(msg`Share`),
    });
}

export default async function Layout({ children }: PropsWithChildren) {
    return (
        <>
            <SourceTabs>
                {DISCOVER_SOURCES.map((x) => (
                    <SourceTab key={x} href={resolveDiscoverUrl(x)} isActive={x === DEFAULT_SOCIAL_SOURCE}>
                        {resolveSourceName(x)}
                    </SourceTab>
                ))}
            </SourceTabs>
            {children}
        </>
    );
}
