import type { ReactNode } from 'react';

import { AppMobileTabBar } from '#/components/MobileTabBar/AppMobileTabBar.js';

// Profile lives under (detail), which omits the primary mobile tab bar; mount it
// here so the Profile tab destination keeps the same bottom nav as the other tabs.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <AppMobileTabBar />
        </>
    );
}
