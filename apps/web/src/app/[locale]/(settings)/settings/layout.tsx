import { msg } from '@lingui/core/macro';
import type { ReactNode } from 'react';

import { SettingsHeader } from '#/app/[locale]/(settings)/components/SettingsHeader.js';
import { SettingsList } from '#/app/[locale]/(settings)/components/SettingsList.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/settings', {
        title: await createPageTitleSSR(msg`Settings`),
    });
}

export default async function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <main className="flex h-screen w-full flex-1 flex-col lg:flex-row">
                <SettingsHeader />
                {/* desktop */}
                <div className="no-scrollbar hidden shrink-0 overflow-y-auto lg:flex">
                    <SettingsList />
                </div>
                <div className="md:no-scrollbar w-full min-w-0 md:overflow-y-auto">{children}</div>
            </main>
        </>
    );
}
