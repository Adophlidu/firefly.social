import { type ReactNode, Suspense } from 'react';

import { AppShell } from '#/components/AppShell.js';
import { ComposeWatcher } from '#/components/Compose/ComposeWatcher.js';

// Perpetuals trading: the navigation sidebar collapses to icons and the
// content column takes the rest of the width.

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <AppShell compactSidebar>
            <main className="w-full md:pl-[93px] lg:pl-[117px]">{children}</main>
            <Suspense fallback={null}>
                <ComposeWatcher />
            </Suspense>
        </AppShell>
    );
}
