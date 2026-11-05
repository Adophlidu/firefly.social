import type { ReactNode } from 'react';

import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

// Shared by the profile page and its category tabs so the aside persists across tab switches.
// The relation pages (/relation/[category]) have no match here and keep the default aside.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <ProfileRightSidebar />
        </>
    );
}
