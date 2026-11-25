import type { ClientToolInvocation } from '@dimensiondev/ui/userClientTools';
import { useEffect, useRef } from 'react';

import type { ChatPageContextKind } from '#/helpers/getAskChatPresets.js';
import { useHasChatAccess } from '#/hooks/useChatAccess.js';
import { useChatPageContextStore } from '#/store/useChatPageContextStore.js';

interface PageContext {
    kind: ChatPageContextKind;
    /** Builds the entity's card; omit when the questions need none (the user's own account). */
    getTool?: () => ClientToolInvocation;
}

/** Identifies what the context would send right now; `null` when its card cannot be built. */
function getContextKey(context: PageContext) {
    try {
        return JSON.stringify(context.getTool?.() ?? null);
    } catch {
        return null;
    }
}

/**
 * Offers the page's primary entity to the docked Firefly AI window as starter prompts while the
 * caller is mounted (`null` offers nothing). Only for users with chat access.
 */
export function useChatPageContext(context: PageContext | null) {
    const register = useChatPageContextStore.use.register();
    const touch = useChatPageContextStore.use.touch();
    const isChatEnabled = useHasChatAccess();
    const active = isChatEnabled ? context : null;

    // Registered once per kind; the window reads the latest card through the ref.
    const contextRef = useRef(active);
    contextRef.current = active;
    const kind = active?.kind;
    const hasTool = !!active?.getTool;
    useEffect(() => {
        if (!kind) return;
        return register({
            kind,
            getTool: hasTool
                ? () => {
                      const getTool = contextRef.current?.getTool;
                      if (!getTool) throw new Error('The page context has no card.');
                      return getTool();
                  }
                : undefined,
        });
    }, [kind, hasTool, register]);

    // The same caller can come to stand for another entity (a token route change under one layout,
    // another perps market): the window holds a snapshot of the card, so tell it to take a new one.
    const key = active ? getContextKey(active) : null;
    // `undefined` until the first run: the registration itself announces the first card.
    const keyRef = useRef<string | null | undefined>(undefined);
    useEffect(() => {
        const previous = keyRef.current;
        keyRef.current = key;
        if (previous !== undefined && key !== null && previous !== key) touch();
    }, [key, touch]);
}
