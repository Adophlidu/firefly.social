'use client';

import { Source } from '@dimensiondev/enums';
import type { ReactNode } from 'react';

import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';

// Token stats only make sense next to the detail page. When the main column is
// gated, keep the default sidebar (ads / calendar / suggestions) instead.
export default function TokenSidebarLayout({ children }: { children: ReactNode }) {
    return (
        <LoginRequiredGuard source={Source.Posts} fallback={<DefaultRightSidebarContent />}>
            {children}
        </LoginRequiredGuard>
    );
}
