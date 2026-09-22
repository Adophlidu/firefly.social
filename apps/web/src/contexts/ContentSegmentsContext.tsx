'use client';

import { useSelectedLayoutSegments } from 'next/navigation.js';
import { createContext, type PropsWithChildren, useContext } from 'react';

const ContentSegmentsContext = createContext<string[] | null>(null);
const EMPTY_SEGMENTS: string[] = [];

/**
 * Publishes the content column's selected layout segments (for example
 * `['(tabs)', '(home)', '(discover)', 'posts']`) to the whole three-column
 * shell. A component rendered inside the `@sidebar` slot only sees the slot's
 * own segments from `useSelectedLayoutSegments`, so it reads this instead.
 */
export function ContentSegmentsProvider({ children }: PropsWithChildren) {
    const segments = useSelectedLayoutSegments();
    return <ContentSegmentsContext.Provider value={segments}>{children}</ContentSegmentsContext.Provider>;
}

/** The content column's segments; empty outside the three-column shell. */
export function useContentSegments() {
    return useContext(ContentSegmentsContext) ?? EMPTY_SEGMENTS;
}
