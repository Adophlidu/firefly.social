'use client';

import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

interface FilterOption<K extends string> {
    key: K;
    icon: ReactNode;
    label: ReactNode;
    count: number;
}

interface ConnectionListToolbarProps<K extends string> {
    showFilters: boolean;
    searchLabel: string;
    query: string;
    onQueryChange: (query: string) => void;
    /** Trailing button, e.g. "Add account". */
    action: ReactNode;
    filterLabel: string;
    filterOptions: Array<FilterOption<K>>;
    activeFilter: K | null;
    onFilterChange: (key: K | null) => void;
    totalCount: number;
}

export function ConnectionListToolbar<K extends string>({
    showFilters,
    searchLabel,
    query,
    onQueryChange,
    action,
    filterLabel,
    filterOptions,
    activeFilter,
    onFilterChange,
    totalCount,
}: ConnectionListToolbarProps<K>) {
    const options = [{ key: null, icon: null, label: <Trans>All</Trans>, count: totalCount }, ...filterOptions];

    return (
        <div className="flex w-full flex-col gap-3">
            <div className="flex w-full items-center gap-3">
                {showFilters ? (
                    <div className="relative flex h-10 min-w-0 grow items-center rounded-xl bg-lightBg px-3 text-main">
                        <SearchIcon width={18} height={18} className="shrink-0" />
                        <SearchInput
                            className="h-8"
                            aria-label={searchLabel}
                            placeholder={searchLabel}
                            value={query}
                            onChange={(ev) => onQueryChange(ev.currentTarget.value)}
                            onClear={() => onQueryChange('')}
                        />
                    </div>
                ) : (
                    <div className="grow" />
                )}
                {action}
            </div>

            {showFilters && filterOptions.length > 1 ? (
                <FilterChips
                    role="group"
                    aria-label={filterLabel}
                    className="no-scrollbar -mx-6 min-w-0 overflow-x-auto px-6"
                >
                    {options.map((option) => (
                        <FilterChip
                            key={option.key ?? 'all'}
                            shape="pill"
                            selected={activeFilter === option.key}
                            onClick={() => onFilterChange(option.key)}
                        >
                            {option.icon}
                            {option.label}
                            <span>{option.count}</span>
                        </FilterChip>
                    ))}
                </FilterChips>
            ) : null}
        </div>
    );
}
