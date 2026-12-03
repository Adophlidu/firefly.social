'use client';

import { FilterChip, FilterChips, type FilterChipShape, type FilterChipSize } from '@dimensiondev/ui/FilterChips';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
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

export const SegmentedSpecimen = memo(function SegmentedSpecimen({
    variant,
}: {
    variant: 'solid' | 'subtle' | 'filled';
}) {
    const [value, setValue] = useState('day');
    return (
        <Tabs value={value} onChange={setValue} variant={variant}>
            <Tab value="day">Day</Tab>
            <Tab value="week">Week</Tab>
            <Tab value="month">Month</Tab>
        </Tabs>
    );
});

const FILTERS = ['Active', 'Resolved'];

export const FilterChipSpecimen = memo(function FilterChipSpecimen({
    size,
    shape,
    touchTarget,
}: {
    size?: FilterChipSize;
    shape?: FilterChipShape;
    touchTarget?: boolean;
}) {
    const [selected, setSelected] = useState(FILTERS[0]);
    return (
        <FilterChips>
            {FILTERS.map((filter) => (
                <FilterChip
                    key={filter}
                    size={size}
                    shape={shape}
                    touchTarget={touchTarget}
                    selected={selected === filter}
                    onClick={() => setSelected(filter)}
                >
                    {filter}
                </FilterChip>
            ))}
        </FilterChips>
    );
});

export const HandRolledUnderlineSpecimen = memo(function HandRolledUnderlineSpecimen() {
    const [active, setActive] = useState(TABS[0]);
    return (
        <nav className="flex w-72 gap-4 border-b border-line">
            {TABS.map((tab) => (
                <button
                    key={tab}
                    type="button"
                    className={cn(
                        'h-10 border-b-2 text-sm font-bold',
                        active === tab ? 'border-highlight text-highlight' : 'border-transparent text-third',
                    )}
                    onClick={() => setActive(tab)}
                >
                    {tab}
                </button>
            ))}
        </nav>
    );
});
