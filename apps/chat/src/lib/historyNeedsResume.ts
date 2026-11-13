import type { SessionStreamEvent } from 'eve/client';
import { idle, openInteractions } from 'eve/events';

import type { ChatSessionHistory } from '#/lib/api.js';
import { foldHistory } from '#/lib/sessionEvents.js';

/**
 * Whether a loaded history ends with work eve has to follow: a running turn,
 * a message admitted but not yet taken in, a running `/compact` or `/clear`
 * (eve's `idle()` is false for each), or a sign-in whose callback resumes the
 * turn by itself. Mounted without a resume, the store would read busy with no
 * stream open, and the composer would stay locked.
 *
 * A turn paused on an approval or a question counts as idle and needs no live
 * stream: its cards are in the history, and answering opens the stream from
 * the saved cursor. A settled history needs no resume either: the next send
 * streams from where the history ends.
 */
export function historyNeedsResume(events: readonly SessionStreamEvent[]): boolean {
    const view = foldHistory(events);
    return !idle(view) || openInteractions(view, { kind: 'sign-in' }).length > 0;
}

/**
 * A cached history that ends inside unfinished work. Only settled turns are
 * cached now, so such an entry was written from a live cursor by the reverted
 * mid-turn cache (#11585); resuming from it never ends.
 */
export function isOpenTurnHistory(history: ChatSessionHistory): boolean {
    return !idle(foldHistory(history.events));
}

// Threads this tab closed while a turn was in flight. Their cached history
// predates that turn, so a reopen has to resume even though it reads settled.
const leftMidTurn = new Set<string>();

export function markLeftMidTurn(sessionId: string): void {
    leftMidTurn.add(sessionId);
}

export function wasLeftMidTurn(sessionId: string): boolean {
    return leftMidTurn.has(sessionId);
}

export function clearLeftMidTurn(sessionId: string): void {
    leftMidTurn.delete(sessionId);
}
