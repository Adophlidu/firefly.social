'use client';

import { ExploreIcon } from '@dimensiondev/icons/ExploreIcon';
import { BaseMenuItem, type BaseMenuItemLinkProps } from '@dimensiondev/ui/BaseMenuItem';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';
import { useExploreEntryHref } from '#/hooks/useExploreEntryHref.js';

interface ExploreEntranceMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
}

// Auto-prefetch stops at the closest loading boundary for dynamic routes. Explore is a primary
// navigation target with a small RSC shell, so cache the complete route before the user opens it.
function ExploreEntranceLink(props: BaseMenuItemLinkProps) {
    return <Link {...props} prefetch />;
}

export const ExploreEntranceMenu = memo<ExploreEntranceMenuProps>(function ExploreEntranceMenu({
    isSelected,
    collapsed,
    size = 20,
}) {
    const href = useExploreEntryHref();

    return (
        <BaseMenuItem
            href={href}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Explore</Trans>}
            icon={<MenuIcon name="explore" SelectedIcon={ExploreIcon} isSelected={isSelected} size={size} />}
            LinkComponent={ExploreEntranceLink}
        />
    );
});
