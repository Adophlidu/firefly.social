import type { ReactNode } from 'react';

import { AppShellFrame } from '#/components/AppShell.js';

// Frame, login, redirect and telegram callbacks: the centered frame without
// the navigation sidebar or the in-app services.
export default function Layout({ children }: { children: ReactNode }) {
    return <AppShellFrame>{children}</AppShellFrame>;
}
