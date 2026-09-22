import type { ReactNode } from 'react';

import { ContentHeader } from '#/components/ContentHeader.js';

// Token pages: like a detail page, but the mobile swap button replaces the
// compose button.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <ContentHeader />
            {children}
        </>
    );
}
