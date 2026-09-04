'use client';

import { InteractiveTippy } from '@dimensiondev/ui/InteractiveTippy';
import { memo, useState } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- passing a Server Component's JSX across the boundary as
// InteractiveTippy's children breaks that clone, so the trigger has to originate in a
// client component rather than directly in the (server) overlays page.
export const InteractiveTippyDemo = memo(function InteractiveTippyDemo() {
    const [count, setCount] = useState(0);

    return (
        <InteractiveTippy
            delay={0}
            appendTo="parent"
            content={
                <div className="flex flex-col gap-2 p-3">
                    <p className="text-sm font-medium">Interactive card</p>
                    <p className="text-xs text-second">Hover stays open so you can click inside.</p>
                    <button
                        type="button"
                        className="rounded-lg border border-secondaryLine px-2.5 py-1 text-xs"
                        onClick={() => setCount((n) => n + 1)}
                    >
                        Clicked {count}
                    </button>
                </div>
            }
        >
            <span className="cursor-default rounded-lg border border-secondaryLine px-2.5 py-1 text-xs leading-6 tracking-wide">
                Hover me
            </span>
        </InteractiveTippy>
    );
});
