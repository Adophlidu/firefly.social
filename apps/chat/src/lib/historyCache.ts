import { type DBSchema, type IDBPDatabase, openDB } from 'idb';

import type { ChatSessionHistory } from '#/lib/api.js';
import { getAccessToken } from '#/lib/auth.js';
import { historyNeedsResume } from '#/lib/historyNeedsResume.js';
import { coveredStreamIndex, hasStreamPositions } from '#/lib/sessionEvents.js';

/**
 * Last `/history` response per thread, so a reopen paints before the agent
 * answers. Entries are keyed by the token's `account_id` (the claim the agent
 * maps to its principal), so another account on this browser never sees them.
 */

const DB_NAME = 'firefly-chat';
const STORE = 'history';
const MAX_ENTRIES = 20;
/**
 * 2: eve 1.0 (stream v27). Entries written before hold v26 events, which eve
 * 1.0 refuses as `initialEvents`, so the upgrade drops them all.
 */
const DB_VERSION = 2;

interface HistoryEntry {
    readonly key: string;
    readonly savedAt: number;
    readonly history: ChatSessionHistory;
}

interface HistoryCacheSchema extends DBSchema {
    [STORE]: { key: string; value: HistoryEntry; indexes: { savedAt: number } };
}

let dbPromise: Promise<IDBPDatabase<HistoryCacheSchema> | null> | undefined;

function getDb(): Promise<IDBPDatabase<HistoryCacheSchema> | null> {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    dbPromise ??= openDB<HistoryCacheSchema>(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion) {
            if (oldVersion > 0 && db.objectStoreNames.contains(STORE)) db.deleteObjectStore(STORE);
            db.createObjectStore(STORE, { keyPath: 'key' }).createIndex('savedAt', 'savedAt');
        },
        // Another tab is upgrading the schema: let it, and reopen at the new version next time.
        blocking(_currentVersion, _blockedVersion, event) {
            (event.target as IDBDatabase).close();
            dbPromise = undefined;
        },
    }).catch(() => null);
    return dbPromise;
}

/** The `account_id` claim of a Firefly JWT, or `null` when it has none. */
export function accountIdFromToken(token: string): string | null {
    const segment = token.split('.')[1];
    if (!segment) return null;

    try {
        const payload: unknown = JSON.parse(atob(segment.replace(/-/g, '+').replace(/_/g, '/')));
        if (typeof payload !== 'object' || payload === null || !('account_id' in payload)) return null;
        const accountId = payload.account_id;
        return typeof accountId === 'string' && accountId ? accountId : null;
    } catch {
        return null;
    }
}

export function getHistoryCacheKey(accountId: string, sessionId: string): string {
    return `${accountId}:${sessionId}`;
}

async function resolveKey(sessionId: string): Promise<string | null> {
    const token = await getAccessToken();
    const accountId = token ? accountIdFromToken(token) : null;
    return accountId ? getHistoryCacheKey(accountId, sessionId) : null;
}

// The cache only speeds up a reopen; every failure falls back to the network.
export async function readCachedHistory(sessionId: string): Promise<ChatSessionHistory | null> {
    try {
        const [db, key] = await Promise.all([getDb(), resolveKey(sessionId)]);
        if (!db || !key) return null;
        const history = (await db.get(STORE, key))?.history ?? null;
        // Belt and braces next to the version bump: never hand eve events it cannot hydrate.
        if (history && !hasStreamPositions(history.events)) {
            await db.delete(STORE, key);
            return null;
        }
        return history;
    } catch {
        return null;
    }
}

export async function writeCachedHistory(sessionId: string, history: ChatSessionHistory): Promise<void> {
    try {
        const [db, key] = await Promise.all([getDb(), resolveKey(sessionId)]);
        if (!db || !key) return;
        // A slow `/history` can land after a turn already cached a later snapshot.
        const existing = await db.get(STORE, key);
        if (existing && !isAtLeastAsNew(history, existing.history)) return;
        await db.put(STORE, { key, savedAt: Date.now(), history });

        const tx = db.transaction(STORE, 'readwrite');
        let excess = (await tx.store.count()) - MAX_ENTRIES;
        let cursor = excess > 0 ? await tx.store.index('savedAt').openCursor() : null;
        while (cursor && excess > 0) {
            await cursor.delete();
            excess -= 1;
            cursor = await cursor.continue();
        }

        await tx.done;
    } catch {
        // Quota or a blocked database: skip caching.
    }
}

export async function deleteCachedHistory(sessionId: string): Promise<void> {
    try {
        const [db, key] = await Promise.all([getDb(), resolveKey(sessionId)]);
        if (db && key) await db.delete(STORE, key);
    } catch {
        // Nothing to clean up.
    }
}

/** The stream cursor a history ends at; without the agent's `streamIndex`, the line its events cover. */
export function historyStreamIndex(history: ChatSessionHistory): number {
    return history.streamIndex ?? coveredStreamIndex(history.events);
}

/** Whether `next` reaches at least as far into the stream as `current`. */
export function isAtLeastAsNew(next: ChatSessionHistory, current: ChatSessionHistory): boolean {
    return historyStreamIndex(next) >= historyStreamIndex(current);
}

/**
 * Whether `fresh` only appends to `cached`. The durable stream is append-only,
 * but `/history` drops superseded turns, so a regenerate elsewhere shifts it.
 */
export function isHistoryPrefix(cached: ChatSessionHistory, fresh: ChatSessionHistory): boolean {
    const length = cached.events.length;
    if (fresh.events.length < length) return false;
    if (length === 0) return true;
    const sameAt = (index: number) => JSON.stringify(cached.events[index]) === JSON.stringify(fresh.events[index]);
    return sameAt(0) && sameAt(length - 1);
}

/**
 * Whether a fresh `/history` has to remount a session mounted from `cached`:
 * it rewrote the thread, or it reaches past a settled cache. A settled mount
 * does not resume, so turns after the cache (a running one included) would
 * stay hidden, and a send there would stream ahead of them.
 */
export function freshHistoryReplacesCache(cached: ChatSessionHistory, fresh: ChatSessionHistory): boolean {
    if (!isHistoryPrefix(cached, fresh)) return true;
    return !historyNeedsResume(cached.events) && historyStreamIndex(fresh) > historyStreamIndex(cached);
}
