import { memo } from 'react';

import { SideBarForDesktop } from '#/components/SideBar/SideBarForDesktop.js';
import { SideBarForMobile } from '#/components/SideBar/SideBarForMobile.js';

interface Props {
    /** Collapse the desktop menu to icons (perpetuals). */
    compact?: boolean;
}

export const SideBar = memo(function SideBar({ compact = false }: Props) {
    return (
        <>
            <SideBarForDesktop compact={compact} />
            <SideBarForMobile />
        </>
    );
});
