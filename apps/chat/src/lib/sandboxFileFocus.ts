import { useSyncExternalStore } from 'react';

/** A sandbox file the History Files tab asked to scroll to, in the thread that produced it. */
export interface SandboxFileFocus {
    sessionId: string;
    url: string;
    /** Changes per request, so asking twice for the same file scrolls twice. */
    nonce: number;
}

let current: SandboxFileFocus | null = null;
let nextNonce = 0;
const listeners = new Set<() => void>();

function emit() {
    for (const listener of listeners) listener();
}

export function requestSandboxFileFocus(sessionId: string, url: string) {
    nextNonce += 1;
    current = { sessionId, url, nonce: nextNonce };
    emit();
}

export function clearSandboxFileFocus(nonce: number) {
    if (current?.nonce !== nonce) return;
    current = null;
    emit();
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** The pending focus request for this thread, if any. */
export function useSandboxFileFocus(sessionId: string | null): SandboxFileFocus | null {
    const focus = useSyncExternalStore(
        subscribe,
        () => current,
        () => null,
    );
    return focus && focus.sessionId === sessionId ? focus : null;
}
