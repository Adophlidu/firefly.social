'use client';

import { UnderlineTab, UnderlineTabs, type UnderlineTabsSize } from '@dimensiondev/ui/UnderlineTabs';
import { memo, useState } from 'react';

const TABS = ['Posts', 'Replies', 'Media'];
const MANY_TABS = ['Lens', 'Farcaster', 'Bluesky', 'Tokens', 'Predictions', 'Articles', 'DAOs', 'Highlights'];

interface Props {
    branded: boolean;
    size: UnderlineTabsSize;
}

export const UnderlineTabsDemo = memo(function UnderlineTabsDemo({ branded, size }: Props) {
    const [active, setActive] = useState(TABS[0]);
    const [manyActive, setManyActive] = useState(MANY_TABS[0]);

    return (
        <div className="flex flex-col gap-6">
            <UnderlineTabs sticky={false} branded={branded} size={size}>
                {TABS.map((tab) => (
                    <UnderlineTab key={tab} active={active === tab} onClick={() => setActive(tab)}>
                        {tab}
                    </UnderlineTab>
                ))}
            </UnderlineTabs>

            {/* Overflowing: left/right scroll arrows appear automatically. */}
            <div className="max-w-[360px]">
                <UnderlineTabs sticky={false} branded={branded} size={size}>
                    {MANY_TABS.map((tab) => (
                        <UnderlineTab key={tab} active={manyActive === tab} onClick={() => setManyActive(tab)}>
                            {tab}
                        </UnderlineTab>
                    ))}
                </UnderlineTabs>
            </div>
        </div>
    );
});
