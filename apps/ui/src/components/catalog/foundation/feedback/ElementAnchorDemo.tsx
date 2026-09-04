'use client';

import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';
import { memo, useState } from 'react';

// ElementAnchor observes intersection against the browser viewport (rootMargin: 200px, no
// custom root) -- exactly like its real call sites (infinite-scroll "load more" triggers).
// The counter increments once this card scrolls into the page's own viewport.
export const ElementAnchorDemo = memo(function ElementAnchorDemo() {
    const [count, setCount] = useState(0);

    return (
        <div className="flex flex-col items-start gap-2">
            <div className="text-xs text-second">Fires when visible on the page: {count}</div>
            <ElementAnchor
                className="rounded-lg border border-secondaryLine px-3 py-2"
                callback={() => setCount((x) => x + 1)}
            >
                <span className="text-xs text-second">anchor</span>
            </ElementAnchor>
        </div>
    );
});
