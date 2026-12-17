import { type ReactNode, Suspense } from 'react';

import { ContentHeader } from '#/components/ContentHeader.js';
import { AppMobileTabBar } from '#/components/MobileTabBar/AppMobileTabBar.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { HeaderSearchBar } from '#/components/Search/SearchBar.js';
import { SubnavSkeleton } from '#/components/SubnavSkeleton.js';

interface Props {
    children: ReactNode;
    subnav: ReactNode;
}

// Search: search/navigator stay in ContentHeader; the @subnav slot is a sibling
// sticky strip (matching (explore)) so it pins under the header and remains
// visible after the mobile header collapses.
//
// md top offset matches HeaderSearchBar's 57px slot (SearchBarSkeleton).
export default function Layout({ children, subnav }: Props) {
    return (
        <>
            <ContentHeader>
                <NavigatorBar />
                <HeaderSearchBar />
            </ContentHeader>
            <div className="sticky top-[var(--mobile-header-offset,54px)] z-30 bg-primaryBottom transition-[top] duration-200 motion-reduce:transition-none md:top-[57px]">
                <Suspense fallback={<SubnavSkeleton />}>{subnav}</Suspense>
            </div>
            {children}
            <AppMobileTabBar />
        </>
    );
}
