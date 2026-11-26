import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import { EMPTY_TAKES_FILTER, type TakesFilter } from '#/helpers/takes/takesFilter.js';

/** The detail pages with a Takes tab; one Takes list is mounted per page at a time. */
export type TakesFilterSurface = 'prediction' | 'perps' | 'token';

interface TakesFilterState {
    filters: Record<TakesFilterSurface, TakesFilter>;
    setFilter: (surface: TakesFilterSurface, patch: Partial<TakesFilter>) => void;
    resetFilter: (surface: TakesFilterSurface) => void;
}

/**
 * Takes tab filter, shared by the funnel in the tab row and the list below it.
 * Not persisted: the list resets it whenever it mounts for another page.
 */
export const useTakesFilterStore = create<TakesFilterState, [['zustand/immer', unknown]]>(
    immer((set) => ({
        filters: { prediction: EMPTY_TAKES_FILTER, perps: EMPTY_TAKES_FILTER, token: EMPTY_TAKES_FILTER },
        setFilter: (surface, patch) =>
            set((state) => {
                state.filters[surface] = { ...state.filters[surface], ...patch };
            }),
        resetFilter: (surface) =>
            set((state) => {
                state.filters[surface] = EMPTY_TAKES_FILTER;
            }),
    })),
);
