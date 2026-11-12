import { type ReactNode, Suspense } from 'react';

import { ContentHeader } from '#/components/ContentHeader.js';
import { ExploreSubnav } from '#/components/Explores/ExploreSubnav.js';
import { AppMobileTabBar } from '#/components/MobileTabBar/AppMobileTabBar.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { HeaderSearchBar } from '#/components/Search/SearchBar.js';
import { SubnavSkeleton } from '#/components/SubnavSkeleton.js';

// Explore: the navigator tabs, the header search bar and the explore subnav.
// The subnav reads its params on the client instead of going through a
// parallel route so navigating between explore pages never blanks it.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <ContentHeader>
                <NavigatorBar />
                <HeaderSearchBar />
                <Suspense fallback={<SubnavSkeleton />}>
                    <ExploreSubnav />
                </Suspense>
            </ContentHeader>
            {children}
            <AppMobileTabBar />
        </>
    );
}
