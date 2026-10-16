'use client';

import { SidebarMenuIcon, type SidebarMenuIconName } from '@dimensiondev/ui/SidebarMenuIcon';
import { type ComponentType, memo, type ReactNode, type SVGProps } from 'react';

interface MenuIconProps {
    name: SidebarMenuIconName;
    /** The solid glyph shown on the active route; hover plays the outline's own motion instead of previewing it. */
    SelectedIcon: ComponentType<SVGProps<SVGSVGElement>>;
    isSelected: boolean;
    size?: number;
    /** Overlays such as an unread badge, positioned against the 20px box. */
    children?: ReactNode;
}

export const MenuIcon = memo(function MenuIcon({ name, SelectedIcon, isSelected, size = 20, children }: MenuIconProps) {
    return (
        <span className="relative flex size-5 items-center justify-center">
            {!isSelected ? (
                <SidebarMenuIcon name={name} size={size} />
            ) : name === 'perpetuals' ? (
                // The infinity asset is wide and has preserveAspectRatio="none"; a square size would stretch it.
                <SelectedIcon />
            ) : (
                <SelectedIcon width={size} height={size} />
            )}
            {children}
        </span>
    );
});
