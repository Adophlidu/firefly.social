const RESERVED_CHAT_SEGMENTS = new Set(['artifacts', 'recents', 'settings', 'share']);

/** A thread id safe to put back into `/chat/:id`. Static chat routes are not thread ids. */
export function returnSessionId(sessionId: string | undefined) {
    if (!sessionId || sessionId.includes('/') || RESERVED_CHAT_SEGMENTS.has(sessionId)) return null;
    return sessionId;
}
