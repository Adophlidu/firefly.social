'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

import type { PerpsMarketSort, PerpsMarketSortKey } from '#/components/Perps/marketSelection.js';

interface Props {
    sortKey: PerpsMarketSortKey;
    sort: PerpsMarketSort;
    className?: string;
    children: ReactNode;
    onSort: (key: PerpsMarketSortKey) => void;
}

/** A column header of the market list; the arrow shows on the column the list is ordered by. */
export const PerpsMarketSortHeader = memo(function PerpsMarketSortHeader({
    sortKey,
    sort,
    className,
    children,
    onSort,
}: Props) {
    const active = sort.key === sortKey;
    return (
        <button
            type="button"
            aria-pressed={active}
            className={cn(
                'flex items-center gap-0.5 rounded text-xs leading-4 outline-none transition-colors hover:text-main focus-visible:ring-2 focus-visible:ring-highlight',
                active ? 'font-semibold text-main' : 'text-second',
                className,
            )}
            onClick={() => onSort(sortKey)}
        >
            {children}
            <ChevronDownIcon
                aria-hidden
                className={cn('size-3 shrink-0', {
                    invisible: !active,
                    'rotate-180': active && !sort.descending,
                })}
            />
        </button>
    );
});
