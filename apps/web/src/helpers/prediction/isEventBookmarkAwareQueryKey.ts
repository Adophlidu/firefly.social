export function isEventBookmarkAwareQueryKey(queryKey: readonly unknown[]) {
    const [scope, area, type] = queryKey;

    if (scope === 'bookmarks' && area === 'events') return true;
    if (scope === 'explore' && area === 'bets') return true;
    if (scope === 'sport' && area === 'recommendations') return true;
    if (scope === 'prediction' && area === 'event') return true;
    if (scope === 'prediction' && area === 'sidebar-recommendations') return true;

    return (
        scope === 'prediction' &&
        area === 'category' &&
        ['props-list', 'sports-list', 'crypto', 'gamma-events'].includes(String(type))
    );
}
