import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';

import { TwitterDeveloperAccountBanner } from '#/components/TwitterDeveloperAccountBanner.js';

interface Props {
    children?: ReactNode;
}

/**
 * The sticky header at the top of the three-column content column. Each
 * route group under (normal) decides what goes in it: the navigator tabs,
 * the search bar and subnav, or nothing for detail pages.
 */
export function ContentHeader({ children }: Props) {
    return (
        <div
            className={cn(
                'sticky top-0 z-40 bg-primaryBottom',
                // Slides away on mobile while the page scrolls down (AppMobileTabBar toggles the flag).
                'transition-transform duration-200 motion-reduce:transition-none max-md:[html[data-mobile-header-collapsed]_&]:-translate-y-full',
            )}
        >
            <div className="px-4 pt-4 empty:hidden min-[1024px]:hidden">
                <TwitterDeveloperAccountBanner />
            </div>
            {children}
        </div>
    );
}
