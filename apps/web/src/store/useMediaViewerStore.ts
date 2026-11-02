import type { ChatFilePreviewKind } from '@dimensiondev/ui/chatFilePreview';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createSelectors } from '#/helpers/createSelector.js';

const DEFAULT_WIDTH_PERCENT = 40;
const MIN_WIDTH_PERCENT = 20;
const MAX_WIDTH_PERCENT = 70;

export function clampMediaViewerWidth(width: number): number {
    return Math.max(MIN_WIDTH_PERCENT, Math.min(MAX_WIDTH_PERCENT, width));
}

/** Dragging left grows the right-side pane. `parentWidthPx` is the split row's width. */
export function mediaViewerWidthAfterDelta(widthPercent: number, deltaPx: number, parentWidthPx: number): number {
    if (parentWidthPx <= 0) return clampMediaViewerWidth(widthPercent);
    return clampMediaViewerWidth(widthPercent - (deltaPx / parentWidthPx) * 100);
}

export interface MediaViewerEntry {
    url: string;
    title: string;
    /** Set for a file the user attached in chat; absent for sandbox previews. */
    fileKind?: ChatFilePreviewKind;
    /** Render the sandbox file's copy saved in this browser; the sandbox itself has stopped. */
    offline?: boolean;
}

interface MediaViewerState {
    isOpen: boolean;
    url: string;
    title: string;
    fileKind: ChatFilePreviewKind | undefined;
    offline: boolean;
    entries: MediaViewerEntry[];
    width: number;
    refreshKey: number;
    open: (options: {
        url: string;
        title?: string;
        fileKind?: ChatFilePreviewKind;
        offline?: boolean;
        entries?: readonly MediaViewerEntry[];
    }) => void;
    select: (url: string) => void;
    setEntries: (entries: readonly MediaViewerEntry[]) => void;
    close: () => void;
    clear: () => void;
    reset: () => void;
    setWidth: (width: number) => void;
    refresh: () => void;
}

export function mergeMediaViewerEntries(
    current: readonly MediaViewerEntry[],
    incoming: readonly MediaViewerEntry[],
): MediaViewerEntry[] {
    const result: MediaViewerEntry[] = [];
    const indexByUrl = new Map<string, number>();
    for (const entry of [...current, ...incoming]) {
        const existing = indexByUrl.get(entry.url);
        if (existing === undefined) {
            indexByUrl.set(entry.url, result.length);
            result.push(entry);
            continue;
        }
        result[existing] = entry;
    }

    return result;
}

const useStateStore = create<MediaViewerState, [['zustand/persist', unknown]]>(
    persist(
        (set) => ({
            isOpen: false,
            url: '',
            title: '',
            fileKind: undefined,
            offline: false,
            entries: [],
            width: DEFAULT_WIDTH_PERCENT,
            refreshKey: 0,

            open: ({ url, title, fileKind, offline = false, entries }) =>
                set((state) => {
                    const nextTitle = title ?? url;
                    const current = { url, title: nextTitle, fileKind, ...(offline ? { offline } : {}) };
                    return {
                        isOpen: true,
                        url,
                        title: nextTitle,
                        fileKind,
                        offline,
                        entries: mergeMediaViewerEntries(entries ?? state.entries, [current]),
                    };
                }),

            select: (url) =>
                set((state) => {
                    const entry = state.entries.find((item) => item.url === url);
                    if (!entry || entry.url === state.url) return state;
                    return {
                        url: entry.url,
                        title: entry.title,
                        fileKind: entry.fileKind,
                        offline: entry.offline ?? false,
                    };
                }),

            setEntries: (entries) =>
                set((state) => ({
                    // The chat's sync carries no offline flag; keep the one an entry was opened with.
                    entries: entries.map((entry) =>
                        state.entries.some((item) => item.url === entry.url && item.offline)
                            ? { ...entry, offline: true }
                            : entry,
                    ),
                    ...(entries.length === 0 && state.isOpen ? { isOpen: false } : {}),
                })),

            // url/title/entries stay until the close animation finishes so
            // the iframe remains painted while the pane collapses.
            close: () => set({ isOpen: false }),

            // Skip if a new open raced the leave animation.
            clear: () =>
                set((state) =>
                    state.isOpen ? state : { url: '', title: '', fileKind: undefined, offline: false, entries: [] },
                ),

            reset: () => set({ isOpen: false, url: '', title: '', fileKind: undefined, offline: false, entries: [] }),

            setWidth: (width) => set({ width: clampMediaViewerWidth(width) }),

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
