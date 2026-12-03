'use client';

import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { Trans } from '@lingui/react/macro';
import type { HTMLProps, ReactNode } from 'react';

import {
    type SearchPredictionEventStatus,
    useSearchPredictionEventStatus,
} from '#/store/useSearchPredictionFilterStore.js';

export const SEARCH_PREDICTION_EVENT_STATUS_OPTIONS: Array<{
    value: SearchPredictionEventStatus;
    label: ReactNode;
}> = [
    {
        value: 'active',
        label: <Trans>Active</Trans>,
    },
    {
        value: 'resolved',
        label: <Trans>Resolved</Trans>,
    },
];

export function SearchPredictionEventStatusTabs({ className, ...props }: HTMLProps<HTMLDivElement>) {
    const [selectedStatus, setEventStatus] = useSearchPredictionEventStatus();

    return (
        <FilterChips {...props} className={cn('no-scrollbar overflow-x-auto px-4 pb-2 pt-3', className)}>
            {SEARCH_PREDICTION_EVENT_STATUS_OPTIONS.map((option) => {
                const selected = selectedStatus === option.value;

                return (
                    <FilterChip
                        key={option.value}
                        selected={selected}
                        className="shrink-0 justify-center"
                        onClick={(event) => {
                            if (selected) handleTabReselect(event);
                            else void setEventStatus(option.value);
                        }}
                    >
                        {option.label}
                    </FilterChip>
                );
            })}
        </FilterChips>
    );
}
