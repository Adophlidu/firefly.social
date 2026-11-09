import { create } from 'zustand';

import { createSelectors } from '#/helpers/createSelector.js';

interface ChatFullscreenState {
    isFullscreen: boolean;
    setFullscreen: (isFullscreen: boolean) => void;
}

/** Whether the chat frame covers the app shell. Survives moving between `/chat` routes; a refresh clears it. */
const useChatFullscreenStoreBase = create<ChatFullscreenState>((set) => ({
    isFullscreen: false,
    setFullscreen: (isFullscreen) => set({ isFullscreen }),
}));

export const useChatFullscreenStore = createSelectors(useChatFullscreenStoreBase);
