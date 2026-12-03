'use client';

import {
    FilterChip,
    FilterChips,
    type FilterChipShape,
    type FilterChipSize,
    type FilterChipsGap,
} from '@dimensiondev/ui/FilterChips';
import { memo, useState } from 'react';

const FILTERS = ['Active', 'Resolved', 'Closed'] as const;

export const FilterChipsDemo = memo(function FilterChipsDemo({
    size,
    shape,
    touchTarget,
    gap,
}: {
    size?: FilterChipSize;
    shape?: FilterChipShape;
    touchTarget?: boolean;
    gap?: FilterChipsGap;
}) {
    const [selected, setSelected] = useState<(typeof FILTERS)[number]>(FILTERS[0]);

    return (
        <FilterChips gap={gap}>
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
