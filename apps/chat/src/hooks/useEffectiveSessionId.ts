import { useEffect, useState } from 'react';

import { CHAT_BASE_PATH } from '#/constants.js';
import { threadPath } from '#/lib/framePath.js';
import { requestHostSessionSync } from '#/lib/iframeBridge.js';
import { setStoredModelId } from '#/lib/modelPreference.js';
import type { ChatModelId } from '#/lib/models.js';

interface UseEffectiveSessionIdOptions {
    /** The route's session id; `null` for a blank chat. */
    sessionId: string | null;
    /** The id the agent stream reports, once it has one. */
    liveSessionId: string | undefined;
    isIncognito: boolean;
    selectedModelId: ChatModelId;
    /** The host's mini window: the mirrored URL keeps `?mini=1` so a reload stays mini. */
    mini: boolean;
    /** This mount is now showing this thread; called before the URL mirrors it. */
    onSessionAssigned: (sessionId: string) => void;
}

/**
 * The thread this mount is showing. Mirrors the `sessionId` prop until the
 * live session has another id (a brand-new chat got its own, or a thread that
 * had ended went on in a new session), then mirrors that into this frame's URL
 * and the host's.
 */
export function useEffectiveSessionId({
    sessionId,
    liveSessionId,
    isIncognito,
    selectedModelId,
    mini,
    onSessionAssigned,
}: UseEffectiveSessionIdOptions): string | null {
    const [effectiveSessionId, setEffectiveSessionId] = useState(sessionId);

    // A brand-new chat (sessionId prop null) gets its id from the first stream
    // event, not from the route. Once it's known, mirror it into the URL so a
    // refresh reopens this thread instead of starting over — via the raw
    // History API, not router.push/replace: those would navigate to
    // `[sessionId]/page.tsx` and remount ChatSession (a new key, per
    // ChatPage), abandoning the live `useEveAgent` store mid-conversation for
    // no reason, since we're already looking at the right thread.
    useEffect(() => {
        if (!liveSessionId || liveSessionId === effectiveSessionId) return;
        setEffectiveSessionId(liveSessionId);
        // Refreshing clears an incognito chat, so its id never reaches a URL.
        if (isIncognito) return;
        setStoredModelId(liveSessionId, selectedModelId);
        onSessionAssigned(liveSessionId);
        // Built from the basePath, not the current pathname: New chat leaves a
        // mirrored id in the address bar, and appending to it stacks ids. Only
        // mini keeps its query (with `embedded=1`); the full page never did.
        window.history.replaceState(null, '', threadPath(CHAT_BASE_PATH, liveSessionId, { embedded: false, mini }));
    }, [isIncognito, liveSessionId, effectiveSessionId, selectedModelId, mini, onSessionAssigned]);

    // Same reasoning as the effect above, but for the HOST's own top-level URL:
    // when embedded, that's the address bar the user actually refreshes, and
    // it's a different document than this one — a `history.replaceState` call
    // here never touches it. Fires whenever effectiveSessionId is non-null for
    // any reason (a brand-new chat's id just arrived above, a thread opened
    // directly from a URL, or one picked from the history panel), so the host
    // stays in sync regardless of how this session became the active one.
    useEffect(() => {
        if (!effectiveSessionId || isIncognito) return;
        requestHostSessionSync(effectiveSessionId);
    }, [effectiveSessionId, isIncognito]);

    return effectiveSessionId;
}
