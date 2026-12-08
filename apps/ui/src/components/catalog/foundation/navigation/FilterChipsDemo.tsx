'use client';

import { FilterChip, FilterChips, type FilterChipsGap, type FilterChipShape } from '@dimensiondev/ui/FilterChips';
import { memo, useState } from 'react';

const FILTERS = ['Active', 'Resolved', 'Closed'];

export const FilterChipsDemo = memo(function FilterChipsDemo({
    shape,
    touchTarget,
    gap,
    animated,
    filters = FILTERS,
    className,
}: {
    shape?: FilterChipShape;
    touchTarget?: boolean;
    gap?: FilterChipsGap;
    animated?: boolean;
    filters?: string[];
    className?: string;
}) {
    const [selected, setSelected] = useState(filters[0]);

    return (
        <FilterChips gap={gap} animated={animated} className={className}>
            {filters.map((filter) => (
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
