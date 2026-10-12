/**
 * True when New chat would only remount the empty page. A stream that fails
 * before eve assigns a session id still leaves the user turn on screen, and
 * that view has to reset even though both ids are still null.
 */
export function isAlreadyBlankChat(
    routeSessionId: string | null,
    liveSessionId: string | null,
    hasLocalThread: boolean,
): boolean {
    return routeSessionId === null && liveSessionId === null && !hasLocalThread;
}
