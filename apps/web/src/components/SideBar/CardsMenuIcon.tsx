'use client';

import CardsMenuImage from '@dimensiondev/assets/cards-menu.png';
import { memo } from 'react';

import { Image } from '#/esm/Image.js';

interface CardsMenuIconProps {
    size?: number;
}

/**
 * The Cards sidebar icon is a multi-color raster logo, the same in the resting and selected states.
 * It lives here rather than in `@dimensiondev/ui/SidebarMenuIcon` because that package is consumed
 * as source by Next (PNG import = `StaticImageData`) and Vite (PNG import = URL string) apps, and
 * declares no image module types. `sidebar-menu-icon smi-cards` hooks it into the shared hover
 * motion in SidebarMenuIcon.css.
 */
export const CardsMenuIcon = memo(function CardsMenuIcon({ size = 20 }: CardsMenuIconProps) {
    return (
        <span className="relative flex size-5 items-center justify-center">
            <Image src={CardsMenuImage} width={size} height={size} alt="" className="sidebar-menu-icon smi-cards" />
        </span>
    );
});
