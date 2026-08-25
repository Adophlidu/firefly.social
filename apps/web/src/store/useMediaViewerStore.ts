import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createSelectors } from '#/helpers/createSelector.js';

const DEFAULT_WIDTH_PERCENT = 40;
const MIN_WIDTH_PERCENT = 20;
const MAX_WIDTH_PERCENT = 70;

interface MediaViewerState {
    isOpen: boolean;
    url: string;
    title: string;
    width: number;
    refreshKey: number;
    open: (options: { url: string; title?: string }) => void;
    close: () => void;
    clear: () => void;
    setWidth: (width: number) => void;
    refresh: () => void;
}

const useStateStore = create<MediaViewerState, [['zustand/persist', unknown]]>(
    persist(
        (set) => ({
            isOpen: false,
            url: '',
            title: '',
            width: DEFAULT_WIDTH_PERCENT,
            refreshKey: 0,

            open: ({ url, title }) => set({ isOpen: true, url, title: title ?? url }),

            // url/title stay until afterLeave so the iframe remains painted
            // through the close animation.
            close: () => set({ isOpen: false }),

            // Skip if a new open raced the leave animation.
            clear: () => set((state) => (state.isOpen ? state : { url: '', title: '' })),

            setWidth: (width) => set({ width: Math.max(MIN_WIDTH_PERCENT, Math.min(MAX_WIDTH_PERCENT, width)) }),

            refresh: () => set((state) => ({ refreshKey: state.refreshKey + 1 })),
        }),
        {
            name: 'firefly-media-viewer',
            storage: createJSONStorage(() => localStorage),
            // Only the layout preference survives a reload — a reopened panel
            // pointing at a stale sandbox URL would just show a dead page.
            partialize: (state) => ({ width: state.width }),
        },
    ),
);

export const useMediaViewerStore = createSelectors(useStateStore);
