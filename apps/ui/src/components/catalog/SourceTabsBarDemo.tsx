'use client';

import { SourceTabsBar } from '@dimensiondev/ui/SourceTabsBar';
import { memo, useState } from 'react';

const TABS = ['Posts', 'Replies', 'Media'];

export const SourceTabsBarDemo = memo(function SourceTabsBarDemo() {
    const [active, setActive] = useState(TABS[0]);
    return (
        <SourceTabsBar className="static">
            {TABS.map((tab) => (
                <button
                    key={tab}
                    type="button"
                    className={
                        active === tab
                            ? 'h-[43px] border-b-4 border-highlight px-3 font-bold text-highlight'
                            : 'h-[43px] border-b-4 border-transparent px-3 font-bold text-third'
                    }
                    onClick={() => setActive(tab)}
                >
                    {tab}
                </button>
            ))}
        </SourceTabsBar>
    );
});
