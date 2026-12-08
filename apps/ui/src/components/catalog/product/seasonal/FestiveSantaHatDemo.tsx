'use client';

import MiniLogo from '@dimensiondev/assets/miniLogo.svg';
import { FestiveSantaHat } from '@dimensiondev/ui/festive/FestiveSantaHat';
import { memo } from 'react';

import { FestiveSkinScope } from '#/components/catalog/product/seasonal/FestiveSkinScope.js';

export const FestiveSantaHatDemo = memo(function FestiveSantaHatDemo() {
    return (
        <FestiveSkinScope>
            {/* The flame at the positioned box's top-left corner, as in apps/web SidebarLogo; the
                top padding leaves room for the crown above the box. */}
            <div className="pt-2">
                <span className="relative flex" data-festive="logo">
                    <MiniLogo width={31} height={40} />
                    <FestiveSantaHat />
                </span>
            </div>
        </FestiveSkinScope>
    );
});
