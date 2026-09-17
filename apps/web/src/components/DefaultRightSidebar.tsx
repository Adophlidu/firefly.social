import { Suspense } from 'react';

import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { LinkCloud } from '#/components/LinkCloud.js';
import { AsideSearchBar } from '#/components/Search/SearchBar.js';

export function DefaultRightSidebar() {
    return (
        <aside className="sticky top-0 z-1 hidden h-screen w-72 shrink-0 flex-col px-4 min-[1024px]:flex lg:w-96">
            <Suspense>
                <AsideSearchBar />
                <div className="no-scrollbar flex flex-1 flex-col gap-4 overflow-auto">
                    <DefaultRightSidebarContent />
                    <LinkCloud />
                </div>
            </Suspense>
        </aside>
    );
}
