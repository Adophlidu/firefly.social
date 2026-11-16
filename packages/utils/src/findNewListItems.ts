export interface FindNewListItemsOptions<T> {
    getKey: (item: T) => string;
    /** When given, an item only counts as new if it is newer than every current item. Guards ranked feeds that reshuffle. */
    getTimestamp?: (item: T) => number | undefined;
}

/** Items of a freshly fetched head page that the current list does not show yet, in head order. */
export function findNewListItems<T>(
    head: readonly T[],
    current: readonly T[],
    options: FindNewListItemsOptions<T>,
): T[] {
    const { getKey, getTimestamp } = options;
    // Nothing to compare against: an empty or not-yet-loaded list has no "new" items.
    if (!current.length) return [];

    const currentKeys = new Set(current.map(getKey));
    const newest = getTimestamp ? current.reduce((max, item) => Math.max(max, getTimestamp(item) ?? 0), 0) : undefined;

    const seen = new Set<string>();
    return head.filter((item) => {
        const key = getKey(item);
        if (currentKeys.has(key) || seen.has(key)) return false;
        seen.add(key);
        if (newest === undefined) return true;
        const timestamp = getTimestamp?.(item);
        return timestamp !== undefined && timestamp > newest;
    });
}
