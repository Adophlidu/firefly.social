'use client';

import { useSelectedLayoutSegment } from 'next/navigation.js';
import { memo, type ReactNode } from 'react';

import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';

interface Props {
    children: ReactNode;
}

/**
 * Body of the `@sidebar` slot layout. The default aside lives here, in the
 * slot's persistent layout, so it survives every navigation between routes
 * that use it instead of remounting with each catch-all page. Routes with an
 * aside of their own sit in the slot's `(override)` group; the selected
 * segment tells the two apart on the server and the client alike.
 */
export const AsideSlot = memo(function AsideSlot({ children }: Props) {
    const isOverride = useSelectedLayoutSegment() === '(override)';
    return (
        <>
            {children}
            {isOverride ? null : <DefaultRightSidebarContent />}
        </>
    );
});
