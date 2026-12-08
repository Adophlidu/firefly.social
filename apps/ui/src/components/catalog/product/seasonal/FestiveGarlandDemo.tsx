'use client';

import { FestiveGarland } from '@dimensiondev/ui/festive/FestiveGarland';
import { type CSSProperties, memo, useLayoutEffect } from 'react';

import { FestiveSkinScope } from '#/components/catalog/product/seasonal/FestiveSkinScope.js';

// The garland reads the app shell's expanded sidebar width; the demo hangs it at the lg width.
const SIDEBAR_WIDTH: CSSProperties & Record<'--sidebar-expanded-width', string> = {
    '--sidebar-expanded-width': '289px',
};

export const FestiveGarlandDemo = memo(function FestiveGarlandDemo() {
    return (
        <FestiveSkinScope>
            <div className="relative h-12 w-[289px]" style={SIDEBAR_WIDTH}>
                <FestiveGarland />
            </div>
        </FestiveSkinScope>
    );
});

export const FestiveGarlandStrandDemo = memo(function FestiveGarlandStrandDemo() {
    // The strand shows only under <html data-festive-mood="full">, which the web app's atmosphere
    // publishes; the specimen stands in for it while mounted.
    useLayoutEffect(() => {
        const root = document.documentElement;
        root.dataset.festiveMood = 'full';
        return () => {
            delete root.dataset.festiveMood;
        };
    }, []);

    return (
        <FestiveSkinScope>
            <div className="relative h-12 w-full max-w-[599px]">
                <FestiveGarland variant="strand" />
            </div>
        </FestiveSkinScope>
    );
});
