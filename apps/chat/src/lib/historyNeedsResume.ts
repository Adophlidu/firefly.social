import { isCurrentTurnBoundaryEvent, type MessageStreamEvent } from 'eve/client';

import type { ChatSessionHistory } from '#/lib/api.js';
import { historyStreamIndex } from '#/lib/historyCache.js';

const TURN_END = new Set(['turn.completed', 'turn.failed', 'turn.cancelled']);

/** Survives tab close so a reopen still forces resume when the cache looks settled. */
const LEFT_MID_TURN_STORAGE_KEY = 'firefly-chat:left-mid-turn';
/** Drop marks older than this so a crashed tab cannot lock a thread forever. */
const LEFT_MID_TURN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function scanTurnLifecycle(events: readonly MessageStreamEvent[]): {
    lastTurnStart: number;
    lastLifecycle: MessageStreamEvent | undefined;
} {
    let lastTurnStart = -1;
    let lastLifecycle: MessageStreamEvent | undefined;
    for (let index = 0; index < events.length; index += 1) {
        const event = events[index]!;
        if (event.type === 'turn.started') {
            lastTurnStart = index;
            lastLifecycle = event;
        } else if (TURN_END.has(event.type) || isCurrentTurnBoundaryEvent(event)) {
            lastLifecycle = event;
        }
    }

    return { lastTurnStart, lastLifecycle };
}

/**
 * Whether a loaded history ends inside a turn that eve has to follow.
 *
 * eve 0.80 resumes from the saved cursor only when it holds exactly
 * `streamIndex` events; dropped turns make it replay the whole durable
 * stream from 0, and sends wait until that replay ends. A settled history
 * needs no resume: the next send streams from `streamIndex`.
 */
export function historyNeedsResume(events: readonly MessageStreamEvent[]): boolean {
    const { lastTurnStart, lastLifecycle } = scanTurnLifecycle(events);
    if (lastLifecycle?.type === 'turn.started') return true;

    // A sign-in still waiting on its callback can continue the turn after it settles.
    const pendingSignIns = new Set<string>();
    for (const event of events.slice(Math.max(lastTurnStart, 0))) {
        const name = (event.data as { name?: unknown }).name;
        if (typeof name !== 'string') continue;
        if (event.type === 'authorization.required') pendingSignIns.add(name);
        else if (event.type === 'authorization.completed') pendingSignIns.delete(name);
    }

    return pendingSignIns.size > 0;
}

/**
 * Drop a trailing in-flight turn from a cached history.
 *
 * Mid-turn snapshots advance `streamIndex` into the live cursor; resuming from
 * there can hang (follow waits on a cursor the durable log never passes). The
 * reopen path needs the last settled prefix + `leftMidTurn` so eve continues
 * from a real durable position.
 */
export function trimHistoryToSettled(history: ChatSessionHistory): ChatSessionHistory {
    const { lastTurnStart, lastLifecycle } = scanTurnLifecycle(history.events);
    if (lastLifecycle?.type !== 'turn.started' || lastTurnStart < 0) return history;

    const events = history.events.slice(0, lastTurnStart);
    const dropped = history.events.length - events.length;
    const streamIndex = Math.max(0, historyStreamIndex(history) - dropped);
    return { ...history, events, streamIndex };
}

// Same-tab switches read the Set; tab close + reopen reads localStorage.
const leftMidTurn = new Set<string>();

type LeftMidTurnStore = Record<string, number>;

function readLeftMidTurnStore(): LeftMidTurnStore {
    if (typeof localStorage === 'undefined') return {};

    try {
        const raw = localStorage.getItem(LEFT_MID_TURN_STORAGE_KEY);
        if (!raw) return {};
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
        const store: LeftMidTurnStore = {};
        const cutoff = Date.now() - LEFT_MID_TURN_TTL_MS;
        for (const [sessionId, markedAt] of Object.entries(parsed)) {
            if (typeof markedAt === 'number' && markedAt >= cutoff) store[sessionId] = markedAt;
        }

        return store;
    } catch {
        return {};
    }
}

function writeLeftMidTurnStore(store: LeftMidTurnStore): void {
    if (typeof localStorage === 'undefined') return;

    try {
        if (Object.keys(store).length === 0) {
            localStorage.removeItem(LEFT_MID_TURN_STORAGE_KEY);
            return;
        }
        localStorage.setItem(LEFT_MID_TURN_STORAGE_KEY, JSON.stringify(store));
    } catch {
        // Private mode or quota: the in-memory Set still covers same-tab switches.
    }
}

export function markLeftMidTurn(sessionId: string, now = Date.now()): void {
    leftMidTurn.add(sessionId);
    const store = readLeftMidTurnStore();
    store[sessionId] = now;
    writeLeftMidTurnStore(store);
}

export function wasLeftMidTurn(sessionId: string): boolean {
    if (leftMidTurn.has(sessionId)) return true;
    const store = readLeftMidTurnStore();
    if (store[sessionId] === undefined) return false;
    leftMidTurn.add(sessionId);
    return true;
}

export function clearLeftMidTurn(sessionId: string): void {
    leftMidTurn.delete(sessionId);
    const store = readLeftMidTurnStore();
    if (store[sessionId] === undefined) return;
    delete store[sessionId];
    writeLeftMidTurnStore(store);
}

/**
 * Quiet resume is for "settled history, just confirm the tail". A thread we
 * left mid-turn may still look settled in the cache, so the composer must stay
 * locked until that resume finishes.
 */
export function allowQuietResume(resumedAfterLeaveMidTurn: boolean): boolean {
    return !resumedAfterLeaveMidTurn;
}
