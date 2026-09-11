'use client';

import { SourceTabsBar } from '@dimensiondev/ui/SourceTabsBar';
import { memo, useState } from 'react';

const TABS = ['Posts', 'Replies', 'Media'];
const MANY_TABS = ['Lens', 'Farcaster', 'Bluesky', 'Tokens', 'Predictions', 'Articles', 'DAOs', 'Highlights'];

function tabClassName(isActive: boolean) {
    return isActive
        ? 'h-[43px] shrink-0 whitespace-nowrap border-b-4 border-highlight px-3 font-bold text-highlight'
        : 'h-[43px] shrink-0 whitespace-nowrap border-b-4 border-transparent px-3 font-bold text-third';
}

export const SourceTabsBarDemo = memo(function SourceTabsBarDemo() {
    const [active, setActive] = useState(TABS[0]);
    const [manyActive, setManyActive] = useState(MANY_TABS[0]);

    return (
        <div className="flex flex-col gap-6">
            <SourceTabsBar className="static">
                {TABS.map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        className={tabClassName(active === tab)}
                        onClick={() => setActive(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </SourceTabsBar>

            {/* Overflowing: left/right scroll arrows appear automatically. */}
            <div className="max-w-[360px]">
                <SourceTabsBar className="static">
                    {MANY_TABS.map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            className={tabClassName(manyActive === tab)}
                            onClick={() => setManyActive(tab)}
                        >
                            {tab}
                        </button>
                    ))}
                </SourceTabsBar>
            </div>
        </div>
    );
});
