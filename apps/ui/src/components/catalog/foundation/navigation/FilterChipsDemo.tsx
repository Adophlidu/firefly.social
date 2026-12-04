'use client';

import { FilterChip, FilterChips, type FilterChipsGap, type FilterChipShape } from '@dimensiondev/ui/FilterChips';
import { memo, useState } from 'react';

const FILTERS = ['Active', 'Resolved', 'Closed'] as const;

export const FilterChipsDemo = memo(function FilterChipsDemo({
    shape,
    touchTarget,
    gap,
    animated,
}: {
    shape?: FilterChipShape;
    touchTarget?: boolean;
    gap?: FilterChipsGap;
    animated?: boolean;
}) {
    const [selected, setSelected] = useState<(typeof FILTERS)[number]>(FILTERS[0]);

    return (
        <FilterChips gap={gap} animated={animated}>
            {FILTERS.map((filter) => (
                <FilterChip
                    key={filter}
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
