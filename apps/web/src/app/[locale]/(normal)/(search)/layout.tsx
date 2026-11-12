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

// Search: the navigator tabs, the header search bar and the per-search-type
// subnav from the @subnav slot.
export default function Layout({ children, subnav }: Props) {
    return (
        <>
            <ContentHeader>
                <NavigatorBar />
                <HeaderSearchBar />
                <Suspense fallback={<SubnavSkeleton />}>{subnav}</Suspense>
            </ContentHeader>
            {children}
            <AppMobileTabBar />
        </>
    );
}
