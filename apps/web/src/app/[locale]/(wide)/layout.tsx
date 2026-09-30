import { type ReactNode, Suspense } from 'react';

import { ComposeWatcher } from '#/components/Compose/ComposeWatcher.js';

// Messages and chat: the content column takes the full width next to the app
// shell's navigation sidebar, with no right aside.

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <main className="w-full">{children}</main>
            <Suspense fallback={null}>
                <ComposeWatcher />
            </Suspense>
        </>
    );
}
