import { type ReactNode, Suspense } from 'react';

import { ComposeWatcher } from '#/components/Compose/ComposeWatcher.js';

// Perpetuals trading: the app shell collapses the navigation sidebar to icons
// (see resolveAppShellMode) and the content column takes the rest of the width.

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
