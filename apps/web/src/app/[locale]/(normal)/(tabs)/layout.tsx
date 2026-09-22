import type { ReactNode } from 'react';

import { ComposeButton } from '#/components/ComposeButton/index.js';
import { ContentHeader } from '#/components/ContentHeader.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';

// Feed-style pages: home, notifications, bookmarks, predictions, clubs and
// the other list pages that share the navigator tabs.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <ContentHeader>
                <NavigatorBar />
            </ContentHeader>
            {children}
            <ComposeButton />
        </>
    );
}
