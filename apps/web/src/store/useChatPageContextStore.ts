import type { ClientToolInvocation } from '@dimensiondev/ui/userClientTools';
import { create } from 'zustand';

import { createSelectors } from '#/helpers/createSelector.js';
import type { ChatPageContextKind } from '#/helpers/getAskChatPresets.js';

interface ChatPageContext {
    kind: ChatPageContextKind;
    /** Built when read, so the card reflects the latest page data. Omitted when the questions need no card. */
    getTool?: () => ClientToolInvocation;
}

interface ChatPageContextState {
    /** The page's primary entity: the most recent registration still mounted. */
    context: ChatPageContext | null;
    /** Every live registration, oldest first. */
    entries: ChatPageContext[];
    /** Bumped when the current entity's card changed without a new registration. */
    revision: number;
    /** Returns the matching unregister, which removes only this registration. */
    register: (context: ChatPageContext) => () => void;
    /** The registered entity now builds a different card (e.g. another market picked on the same page). */
    touch: () => void;
}

/**
 * The entity of the page the user is on, which the docked Firefly AI window offers as starter
 * prompts. Pages register it with `useChatPageContext`; a detail page's "Ask Firefly AI" button does so
 * through its `pageContext` prop.
 *
 * During a route change the next page mounts before the previous one unmounts, so each
 * registration is tracked by identity: the old page's unregister drops only its own entry and
 * never clears the new page's.
 */
const useChatPageContextStoreBase = create<ChatPageContextState>((set, get) => ({
    context: null,
    entries: [],
    revision: 0,
    touch: () => set({ revision: get().revision + 1 }),
    register: (context) => {
        // A fresh object per registration, so the same `context` registered twice stays two entries.
        const entry: ChatPageContext = { ...context };
        const entries = [...get().entries, entry];
        set({ entries, context: entry });
        return () => {
            const current = get().entries;
            if (!current.includes(entry)) return;
            const next = current.filter((item) => item !== entry);
            set({ entries: next, context: next.at(-1) ?? null });
        };
    },
}));

export const useChatPageContextStore = createSelectors(useChatPageContextStoreBase);
