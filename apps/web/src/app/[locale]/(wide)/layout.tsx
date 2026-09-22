import { type ReactNode, Suspense } from 'react';

import { AppShell } from '#/components/AppShell.js';
import { ComposeWatcher } from '#/components/Compose/ComposeWatcher.js';

// Messages and chat: the content column takes the full width next to the
// navigation sidebar, with no right aside.

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <AppShell>
            <main className="w-full md:pl-[235px] lg:pl-[289px]">{children}</main>
            <Suspense fallback={null}>
                <ComposeWatcher />
            </Suspense>
        </AppShell>
    );
}
