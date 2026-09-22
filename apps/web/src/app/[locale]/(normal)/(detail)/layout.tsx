import type { ReactNode } from 'react';

import { ComposeButton } from '#/components/ComposeButton/index.js';
import { ContentHeader } from '#/components/ContentHeader.js';

// Detail pages (post, article, profile, prediction events) own their header
// and render no navigator tabs.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <ContentHeader />
            {children}
            <ComposeButton />
        </>
    );
}
