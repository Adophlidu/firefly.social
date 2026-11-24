import type { ClientToolInvocation } from '@dimensiondev/ui/userClientTools';
import { create } from 'zustand';

import { createSelectors } from '#/helpers/createSelector.js';

export type ChatHandoff =
    | { tool: ClientToolInvocation; prompt?: string; autoSend: boolean }
    /** A library file from the chat's Artifacts page; the chat iframe validates it. */
    | { artifact: Record<string, unknown> };

interface ChatHandoffState {
    handoff: ChatHandoff | null;
    set: (handoff: ChatHandoff) => void;
    /** Read and clear in one step, so a handoff is delivered at most once. */
    take: () => ChatHandoff | null;
}

/**
 * The entity (or library file) an "Ask Firefly AI" entry hands to the chat iframe. In-memory on
 * purpose: ChatEmbed delivers it on the iframe's `compose-ready`, and a
 * refresh must not send it again.
 */
const useChatHandoffStoreBase = create<ChatHandoffState>((set, get) => ({
    handoff: null,
    set: (handoff) => set({ handoff }),
    take: () => {
        const { handoff } = get();
        if (handoff) set({ handoff: null });
        return handoff;
    },
}));

export const useChatHandoffStore = createSelectors(useChatHandoffStoreBase);
