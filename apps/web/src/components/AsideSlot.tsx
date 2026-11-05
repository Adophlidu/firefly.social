'use client';

import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname, useSelectedLayoutSegment } from 'next/navigation.js';
import { memo, type ReactNode } from 'react';

import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';
import { resolveSignedOutPromo } from '#/helpers/resolveSignedOutPromo.js';

interface Props {
    children: ReactNode;
}

/**
 * Body of the `@sidebar` slot layout. The default aside lives here, in the
 * slot's persistent layout, so it survives every navigation between routes
 * that use it instead of remounting with each catch-all page. Routes with an
 * aside of their own sit in the slot's `(override)` group; the selected
 * segment tells the two apart on the server and the client alike.
 * Signed-out visitors also get the sign-in card on routes `resolveSignedOutPromo` picks.
 */
export const AsideSlot = memo(function AsideSlot({ children }: Props) {
    const isOverride = useSelectedLayoutSegment() === '(override)';
    const loginCard = !!resolveSignedOutPromo(stripLocalePathname(usePathname()))?.loginCard;
    return (
        <>
            {children}
            {isOverride ? null : <ProfileRightSidebar enabled={loginCard} withDefaultContent />}
        </>
    );
});
