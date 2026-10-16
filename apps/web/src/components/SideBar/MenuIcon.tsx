'use client';

import type { IconComponent } from '@dimensiondev/icons/createIcon';
import { SidebarMenuIcon, type SidebarMenuIconName } from '@dimensiondev/ui/SidebarMenuIcon';
import { memo, type ReactNode } from 'react';

interface MenuIconProps {
    name: SidebarMenuIconName;
    /** The glyph whose filled style shows on the active route; hover plays the outline's own motion instead. */
    SelectedIcon: IconComponent;
    isSelected: boolean;
    size?: number;
    /** Overlays such as an unread badge, positioned against the 20px box. */
    children?: ReactNode;
}

export const MenuIcon = memo(function MenuIcon({ name, SelectedIcon, isSelected, size = 20, children }: MenuIconProps) {
    return (
        <span className="relative flex size-5 items-center justify-center">
            {isSelected ? (
                <SelectedIcon variant="filled" width={size} height={size} />
            ) : (
                <SidebarMenuIcon name={name} size={size} />
            )}
            {children}
        </span>
    );
});
