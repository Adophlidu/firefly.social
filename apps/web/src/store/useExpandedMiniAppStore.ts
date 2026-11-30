import { create } from 'zustand';

interface ExpandedMiniAppStore {
    /** Feed posts whose frame embeds were expanded inline, keyed by `${source}:${postId}`. */
    expanded: Record<string, true>;
    expand: (source: string, postId: string) => void;
}

export function getExpandedMiniAppKey(source: string, postId: string) {
    return `${source}:${postId}`;
}

/** Feed posts launch Mini Apps from the action bar; V1 frames open by expanding the full card in the body. */
export const useExpandedMiniAppStore = create<ExpandedMiniAppStore>((set) => ({
    expanded: {},
    expand: (source, postId) =>
        set((state) => ({ expanded: { ...state.expanded, [getExpandedMiniAppKey(source, postId)]: true } })),
}));
