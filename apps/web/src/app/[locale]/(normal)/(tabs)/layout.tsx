import type { ReactNode } from 'react';

import { AddEmailReminderBanner } from '#/components/AddEmailReminderBanner.js';
import { ContentHeader } from '#/components/ContentHeader.js';
import { AppMobileTabBar } from '#/components/MobileTabBar/AppMobileTabBar.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';

// Feed-style pages: home, notifications, bookmarks, predictions and the
// other list pages that share the navigator tabs. Club pages live under
// (detail) so they only render DetailHeader, not NavigatorBar.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <ContentHeader>
                <NavigatorBar />
            </ContentHeader>
            {/* Below the header, not above it: the header stays at the top of the column on mobile.
                `empty:hidden`: no dead padding when the banner decides not to show. */}
            <div className="px-4 pt-4 empty:hidden">
                <AddEmailReminderBanner />
            </div>
            {children}
            <AppMobileTabBar />
        </>
    );
}
