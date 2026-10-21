import { useState } from 'react';

// Search and group filters only appear once the list is long enough to need them.
const FILTER_THRESHOLD = 6;

interface ConnectionGroup<K extends string, T> {
    key: K;
    items: T[];
}

export function useConnectionListFilters<K extends string, T>(
    groups: Array<ConnectionGroup<K, T>>,
    matches: (item: T, query: string) => boolean,
) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<K | null>(null);

    const totalCount = groups.reduce((acc, { items }) => acc + items.length, 0);
    const showFilters = totalCount >= FILTER_THRESHOLD;
    const normalizedQuery = showFilters ? query.trim().toLowerCase() : '';
    // Fall back to "All" when the selected group no longer has items.
    const activeFilter = showFilters && groups.some(({ key }) => key === filter) ? filter : null;

    const visibleGroups = groups
        .filter(({ key }) => !activeFilter || key === activeFilter)
        .map(({ key, items }) => ({
            key,
            total: items.length,
            items: normalizedQuery ? items.filter((item) => matches(item, normalizedQuery)) : items,
        }))
        .filter(({ items }) => items.length);

    return {
        query,
        setQuery,
        activeFilter,
        setFilter,
        totalCount,
        showFilters,
        searching: !!normalizedQuery,
        visibleGroups,
    };
}
