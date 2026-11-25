'use client';

import { createContext, useContext } from 'react';

/**
 * True inside a virtualized feed (or other link-dense UI such as the prediction category tabs).
 * Rows mount and unmount as the list scrolls, and each visible link would otherwise fire an RSC
 * prefetch, so `Link` there waits for a hover, focus or touch before prefetching.
 */
export const FeedLinkPrefetchContext = createContext(false);

export function useIsFeedLink() {
    return useContext(FeedLinkPrefetchContext);
}
