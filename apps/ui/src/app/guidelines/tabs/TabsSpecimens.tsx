'use client';

import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { memo, useState } from 'react';

const TABS = ['Posts', 'Replies', 'Media'];

export const UnderlineSpecimen = memo(function UnderlineSpecimen({ branded }: { branded: boolean }) {
    const [active, setActive] = useState(TABS[0]);
    return (
        <div className="w-72">
            <UnderlineTabs sticky={false} size="md" branded={branded}>
                {TABS.map((tab) => (
                    <UnderlineTab key={tab} active={active === tab} onClick={() => setActive(tab)}>
                        {tab}
                    </UnderlineTab>
                ))}
            </UnderlineTabs>
        </div>
    );
});

export const SegmentedSpecimen = memo(function SegmentedSpecimen({ variant }: { variant: 'solid' | 'subtle' }) {
    const [value, setValue] = useState('day');
    return (
        <Tabs value={value} onChange={setValue} variant={variant}>
            <Tab value="day">Day</Tab>
            <Tab value="week">Week</Tab>
            <Tab value="month">Month</Tab>
        </Tabs>
    );
});
