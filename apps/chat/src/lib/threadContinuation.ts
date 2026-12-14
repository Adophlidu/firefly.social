import {
    ApiError,
    type ChatSessionHistory,
    type ChatSessionRow,
    continueSession,
    getSession,
    getSessionHistory,
    updateSession,
} from '#/lib/api.js';
import { readCachedHistory, writeCachedHistory } from '#/lib/historyCache.js';

/** Sessions one conversation may span here; a longer one starts at the newest of these. */
const MAX_THREAD_SESSIONS = 10;

/** Whether the agent refused for good (a private thread, or continuing is switched off), not a failure to retry. */
export function isContinuationRefused(error: unknown): boolean {
    return error instanceof ApiError && (error.status === 400 || error.status === 403 || error.status === 404);
}

export interface Continuation {
    /** The thread that takes the next message. Empty when it was just created. */
    readonly history: ChatSessionHistory;
    /** Threads between the one continued and `history`, oldest first. */
    readonly skipped: readonly ChatSessionHistory[];
    readonly created: boolean;
}

/** The row of a thread that was just created: the old one's, under the new id. */
function continuationRow(previous: ChatSessionRow | null, from: string, sessionId: string): ChatSessionRow {
    const now = new Date().toISOString();
    return {
        title: null,
        isPinned: false,
        pinnedAt: null,
        ...previous,
        sessionId,
        channel: null,
        isArchived: false,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
        continuedFrom: from,
        continuedBy: null,
    };
}

/** Continues a thread that no longer takes messages. One already continued elsewhere opens where it now stands. */
export async function openContinuation(from: string, previous: ChatSessionRow | null): Promise<Continuation> {
    const { sessionId, created } = await continueSession(from);
    if (created) {
        const session = continuationRow(previous, from, sessionId);
        return { history: { session, events: [], streamIndex: 0 }, skipped: [], created };
    }

    const skipped: ChatSessionHistory[] = [];
    let history = await getSessionHistory(sessionId);
    while (history.session.continuedBy && skipped.length < MAX_THREAD_SESSIONS) {
        skipped.push(history);
        history = await getSessionHistory(history.session.continuedBy);
    }

    return { history, skipped, created };
}

/** The old thread leaves the lists, so its pin and bookmark move to the one that stands for it. */
export async function moveThreadFlags(from: string, to: string): Promise<void> {
    const { session } = await getSession(from);
    const flags = [session.isPinned ? 'isPinned' : null, session.isBookmarked ? 'isBookmarked' : null] as const;
    const patch = (value: boolean) => Object.fromEntries(flags.flatMap((flag) => (flag ? [[flag, value]] : [])));
    if (!flags.some(Boolean)) return;
    await updateSession(to, patch(true));
    await updateSession(from, patch(false));
}

/** A thread that was continued takes no more turns, so a copy saved since then is complete. */
async function loadContinuedThread(sessionId: string): Promise<ChatSessionHistory> {
    const cached = await readCachedHistory(sessionId);
    if (cached?.session.continuedBy) return cached;
    const history = await getSessionHistory(sessionId);
    void writeCachedHistory(sessionId, history);
    return history;
}

/** The threads a conversation went through before `session`, oldest first. Stops at one that does not load. */
export async function loadEarlierThreads(session: ChatSessionRow): Promise<readonly ChatSessionHistory[]> {
    const threads: ChatSessionHistory[] = [];
    const seen = new Set([session.sessionId]);
    let next = session.continuedFrom;
    while (next && !seen.has(next) && threads.length < MAX_THREAD_SESSIONS) {
        seen.add(next);
        try {
            const history = await loadContinuedThread(next);
            threads.unshift(history);
            next = history.session.continuedFrom;
        } catch {
            break;
        }
    }

    return threads;
}
