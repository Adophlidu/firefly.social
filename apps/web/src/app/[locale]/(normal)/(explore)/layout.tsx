import { type ReactNode, Suspense } from 'react';

import { ContentHeader } from '#/components/ContentHeader.js';
import { ExploreSubnav } from '#/components/Explores/ExploreSubnav.js';
import { AppMobileTabBar } from '#/components/MobileTabBar/AppMobileTabBar.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { HeaderSearchBar } from '#/components/Search/SearchBar.js';
import { SubnavSkeleton } from '#/components/SubnavSkeleton.js';

// Explore: search/navigator stay in ContentHeader; the subnav is a sibling sticky
// strip (same split as predictions/category) so it can pin under the header and
// remain after the mobile header collapses. The subnav reads its params on the
// client instead of a parallel route so navigating between explore pages never
// blanks it.
//
// md top offset matches HeaderSearchBar's 57px slot (SearchBarSkeleton).
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <ContentHeader>
                <NavigatorBar />
                <HeaderSearchBar />
            </ContentHeader>
            <div className="sticky top-[var(--mobile-header-offset,54px)] z-30 bg-primaryBottom transition-[top] duration-200 motion-reduce:transition-none md:top-[57px]">
                <Suspense fallback={<SubnavSkeleton />}>
                    <ExploreSubnav />
                </Suspense>
            </div>
            {children}
            <AppMobileTabBar />
        </>
    );
}
