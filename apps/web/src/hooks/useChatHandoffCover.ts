'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';

/** Fallback for a frame that never confirms the handoff (an older chat build, a dropped message). */
export const CHAT_HANDOFF_COVER_TIMEOUT_MS = 4000;

/**
 * Keeps the chat frame behind the host's spinner while it takes an "Ask Firefly AI" handoff. The
 * frame boots as a blank chat and only applies the handoff after its `compose-ready` round trip, so
 * without this the user sees the empty welcome screen flash before the conversation.
 *
 * The frame mounted while a handoff is pending is covered until it reports `compose-applied`
 * (call `release`), or until the timeout.
 */
export function useChatHandoffCover(iframeKey: string) {
    const hasPendingHandoff = useChatHandoffStore.use.handoff() !== null;
    const [coveredIframeKey, setCoveredIframeKey] = useState<string | null>(null);

    // A layout effect, so the cover is in place before the frame can paint.
    useLayoutEffect(() => {
        if (hasPendingHandoff) setCoveredIframeKey(iframeKey);
    }, [hasPendingHandoff, iframeKey]);

    useEffect(() => {
        if (!coveredIframeKey) return;
        const timer = setTimeout(() => setCoveredIframeKey(null), CHAT_HANDOFF_COVER_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [coveredIframeKey]);

    const release = useCallback(() => setCoveredIframeKey(null), []);

    return { isCovered: coveredIframeKey === iframeKey, release };
}
