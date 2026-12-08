import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';

import { FestiveHeaderStrand } from '#/components/Festive/FestiveHeaderStrand.js';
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
                // Glass on mobile, drawn by the layer below; opaque from md up.
                'sticky top-0 z-40 bg-primaryBottom max-md:bg-transparent',
                // Slides away on mobile while the page scrolls down (AppMobileTabBar toggles the flag).
                'transition-transform duration-200 motion-reduce:transition-none max-md:[html[data-mobile-header-collapsed]_&]:-translate-y-full',
            )}
        >
            {/* backdrop-filter lives on its own layer: on the header itself it would become the
                containing block of fixed descendants (the full-screen search suggestions). */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 bg-primaryBottom/80 backdrop-blur-xl backdrop-saturate-150 md:hidden"
            />
            <div className="px-4 pt-4 empty:hidden min-[1024px]:hidden">
                <TwitterDeveloperAccountBanner />
            </div>
            {children}
            {/* String lights along the header (Christmas skin); renders nothing while the skin is off. */}
            <FestiveHeaderStrand />
        </div>
    );
}
