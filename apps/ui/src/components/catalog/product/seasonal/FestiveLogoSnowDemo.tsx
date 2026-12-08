'use client';

import Wordmark from '@dimensiondev/assets/firefly.svg';
import MiniLogo from '@dimensiondev/assets/miniLogo.svg';
import { FestiveLogoSnow } from '@dimensiondev/ui/festive/FestiveLogoSnow';
import { memo } from 'react';

import { FestiveSkinScope } from '#/components/catalog/product/seasonal/FestiveSkinScope.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const FestiveLogoSnowDemo = memo(function FestiveLogoSnowDemo() {
    return (
        <FestiveSkinScope>
            <div className="flex flex-wrap items-end gap-12">
                <Swatch label='placement="sidebar"'>
                    {/* The desktop sidebar logo: flame, then the wordmark, as in apps/web SidebarLogo. */}
                    <span className="relative flex items-center text-main">
                        <MiniLogo width={31} height={40} />
                        <Wordmark width={93} height={16} className="ml-5 translate-y-[3px]" />
                        <FestiveLogoSnow />
                    </span>
                </Swatch>
                <Swatch label='placement="wordmark"'>
                    {/* A bare wordmark as its positioned parent: the mobile header. */}
                    <span className="relative inline-flex text-main">
                        <Wordmark width={93} height={16} />
                        <FestiveLogoSnow placement="wordmark" />
                    </span>
                </Swatch>
            </div>
        </FestiveSkinScope>
    );
});
