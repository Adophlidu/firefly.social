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
    /** Overlays such as an unread badge, positioned against the icon box (24px mobile / 20px md+). */
    children?: ReactNode;
}

export const MenuIcon = memo(function MenuIcon({ name, SelectedIcon, isSelected, size = 20, children }: MenuIconProps) {
    // Mobile drawer uses text-xl; keep the glyph at 24px so it matches. Desktop rail stays at 20px.
    return (
        <span className="relative flex size-6 items-center justify-center md:size-5 [&>svg]:size-6 md:[&>svg]:size-5">
            {isSelected ? (
                <SelectedIcon variant="filled" width={size} height={size} />
            ) : (
                <SidebarMenuIcon name={name} size={size} />
            )}
            {children}
        </span>
    );
});
