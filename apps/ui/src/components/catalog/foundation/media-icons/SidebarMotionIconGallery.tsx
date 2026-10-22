'use client';

import { SidebarMenuIcon, type SidebarMenuIconName } from '@dimensiondev/ui/SidebarMenuIcon';
import { memo } from 'react';

import { Swatch } from '#/components/catalog/shared/Swatch.js';
import { SwatchGrid } from '#/components/catalog/shared/SwatchGrid.js';

/** Every glyph SidebarMenuIcon draws, in sidebar order. */
const SIDEBAR_MOTION_ICONS: readonly SidebarMenuIconName[] = [
    'home',
    'explore',
    'perpetuals',
    'predictions',
    'messages',
    'notifications',
    'bookmarks',
    'chat',
    'profile',
    'settings',
];

/**
 * One cell per glyph. SidebarMenuIcon.css keys the motion on a `.sidebar-nav-link[data-icon-playing]`
 * ancestor, so each cell plays the part BaseMenuItem plays in the real sidebar: the flag goes on at
 * pointer enter and comes off when the glyph's animation ends, never at pointer leave.
 */
export const SidebarMotionIconGallery = memo(function SidebarMotionIconGallery() {
    return (
        <SwatchGrid>
            {SIDEBAR_MOTION_ICONS.map((name) => (
                <Swatch key={name} label={name}>
                    <span
                        className="sidebar-nav-link flex size-10 items-center justify-center rounded-lg text-main hover:bg-lightBg"
                        onPointerEnter={(event) => {
                            if (event.pointerType === 'touch') return;
                            event.currentTarget.setAttribute('data-icon-playing', '');
                        }}
                        onAnimationEnd={(event) => event.currentTarget.removeAttribute('data-icon-playing')}
                    >
                        <SidebarMenuIcon name={name} size={24} />
                    </span>
                </Swatch>
            ))}
        </SwatchGrid>
    );
});
