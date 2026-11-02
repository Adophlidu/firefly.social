import { isAllowedSandboxPreviewUrl, type SandboxPreviewKind } from '#/sandboxPreview.js';

/**
 * Offline copies of the files sandbox previews point at, kept in this browser's IndexedDB so a
 * file still opens after its sandbox stops. apps/chat writes them; the History drawer (apps/web
 * host and standalone apps/chat) lists them. Both reach the store on the same origin through the
 * `/chat-iframe` reverse proxy.
 */

const SANDBOX_FILE_MAX_BYTES = 25 * 1024 * 1024;
const SANDBOX_FILES_MAX_TOTAL_BYTES = 500 * 1024 * 1024;

const DB_NAME = 'firefly-sandbox-files';
const DB_VERSION = 1;
const FILE_STORE = 'files';
const CONTENT_STORE = 'contents';
const CHANGE_CHANNEL = 'firefly-sandbox-files';
const PROXY_PATH = '/chat-iframe/api/sandbox-preview';

export interface SandboxFileRecord {
    url: string;
    sessionId: string;
    /** Display title the agent gave the preview, if any. */
    title: string | null;
    kind: SandboxPreviewKind;
    createdAt: number;
    /** Epoch ms when the sandbox stops, when the tool said so. */
    expiresAt: number | null;
    /** Bytes of the offline copy; null until one is saved. */
    size: number | null;
    savedAt: number | null;
    contentType: string | null;
}

export interface SandboxFileInput {
    url: string;
    sessionId: string;
    title?: string | null;
    kind: SandboxPreviewKind;
    expiresAt: number | null;
}

function isSandboxFileRecord(value: unknown): value is SandboxFileRecord {
    if (!value || typeof value !== 'object') return false;
    const record = value as Record<string, unknown>;
    return (
        typeof record.url === 'string' &&
        isAllowedSandboxPreviewUrl(record.url) &&
        typeof record.sessionId === 'string' &&
        typeof record.kind === 'string' &&
        typeof record.createdAt === 'number'
    );
}

/** Merges a sighting into the stored record, keeping when it was first seen and its saved copy. */
export function mergeSandboxFileRecord(
    existing: SandboxFileRecord | null,
    input: SandboxFileInput,
    now = Date.now(),
): SandboxFileRecord {
    return {
        url: input.url,
        sessionId: input.sessionId,
        title: input.title ?? existing?.title ?? null,
        kind: input.kind,
        createdAt: existing?.createdAt ?? now,
        expiresAt: input.expiresAt ?? existing?.expiresAt ?? null,
        size: existing?.size ?? null,
        savedAt: existing?.savedAt ?? null,
        contentType: existing?.contentType ?? null,
    };
}

/** Saved copies to drop, least recently saved first, until the total fits `maxTotal`. */
export function pickSandboxFileEvictions(
    records: readonly SandboxFileRecord[],
    maxTotal = SANDBOX_FILES_MAX_TOTAL_BYTES,
): string[] {
    const saved = records.filter((record) => record.size !== null);
    let total = saved.reduce((sum, record) => sum + (record.size ?? 0), 0);
    const evicted: string[] = [];
    for (const record of [...saved].sort((a, b) => (a.savedAt ?? 0) - (b.savedAt ?? 0))) {
        if (total <= maxTotal) break;
        total -= record.size ?? 0;
        evicted.push(record.url);
    }

    return evicted;
}

/** Newest first. */
export function sortSandboxFiles(records: readonly SandboxFileRecord[]): SandboxFileRecord[] {
    return [...records].sort((a, b) => b.createdAt - a.createdAt);
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
    dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            request.result.createObjectStore(FILE_STORE, { keyPath: 'url' });
            request.result.createObjectStore(CONTENT_STORE);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    }).catch((error: unknown) => {
        dbPromise = null;
        throw error;
    });
    return dbPromise;
}

function promisify<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}

function notifyChange() {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(CHANGE_CHANNEL);
    channel.postMessage('changed');
    channel.close();
}

/** Calls `listener` when another document (or this one) changes the store. */
export function subscribeSandboxFiles(listener: () => void): () => void {
    if (typeof BroadcastChannel === 'undefined') return () => {};
    const channel = new BroadcastChannel(CHANGE_CHANNEL);
    channel.onmessage = () => listener();
    return () => channel.close();
}

export async function listSandboxFiles(): Promise<SandboxFileRecord[]> {
    const db = await openDb();
    const all: unknown[] = await promisify(db.transaction(FILE_STORE, 'readonly').objectStore(FILE_STORE).getAll());
    return sortSandboxFiles(all.filter(isSandboxFileRecord));
}

export async function getSandboxFile(url: string): Promise<SandboxFileRecord | null> {
    const db = await openDb();
    const value: unknown = await promisify(db.transaction(FILE_STORE, 'readonly').objectStore(FILE_STORE).get(url));
    return isSandboxFileRecord(value) ? value : null;
}

/** Records a preview the thread produced. Returns the stored record. */
export async function recordSandboxFile(input: SandboxFileInput): Promise<SandboxFileRecord> {
    const db = await openDb();
    const transaction = db.transaction(FILE_STORE, 'readwrite');
    const store = transaction.objectStore(FILE_STORE);
    const existing: unknown = await promisify(store.get(input.url));
    const next = mergeSandboxFileRecord(isSandboxFileRecord(existing) ? existing : null, input);
    const changed = JSON.stringify(existing) !== JSON.stringify(next);
    if (changed) store.put(next);
    await transactionDone(transaction);
    if (changed) notifyChange();
    return next;
}

/** Stores the offline copy of a recorded file, then trims the oldest copies past the total cap. */
export async function saveSandboxFileContent(url: string, content: Blob): Promise<void> {
    if (content.size > SANDBOX_FILE_MAX_BYTES) return;
    const db = await openDb();
    const transaction = db.transaction([FILE_STORE, CONTENT_STORE], 'readwrite');
    const files = transaction.objectStore(FILE_STORE);
    const contents = transaction.objectStore(CONTENT_STORE);
    const existing: unknown = await promisify(files.get(url));
    if (!isSandboxFileRecord(existing)) {
        transaction.abort();
        return;
    }
    const updated: SandboxFileRecord = {
        ...existing,
        size: content.size,
        savedAt: Date.now(),
        contentType: content.type || null,
    };
    files.put(updated);
    contents.put(content, url);

    const all: unknown[] = await promisify(files.getAll());
    for (const evictUrl of pickSandboxFileEvictions(all.filter(isSandboxFileRecord))) {
        const record = all.find((item) => isSandboxFileRecord(item) && item.url === evictUrl) as SandboxFileRecord;
        files.put({ ...record, size: null, savedAt: null, contentType: null });
        contents.delete(evictUrl);
    }
    await transactionDone(transaction);
    notifyChange();
}

/** Drops every file a deleted thread produced, saved copies included. */
export async function deleteSandboxFilesForSession(sessionId: string): Promise<void> {
    const db = await openDb();
    const transaction = db.transaction([FILE_STORE, CONTENT_STORE], 'readwrite');
    const files = transaction.objectStore(FILE_STORE);
    const contents = transaction.objectStore(CONTENT_STORE);
    const all: unknown[] = await promisify(files.getAll());
    for (const record of all.filter(isSandboxFileRecord)) {
        if (record.sessionId !== sessionId) continue;
        files.delete(record.url);
        contents.delete(record.url);
    }
    await transactionDone(transaction);
    notifyChange();
}

export async function readSandboxFileContent(url: string): Promise<Blob | null> {
    const db = await openDb();
    const value: unknown = await promisify(
        db.transaction(CONTENT_STORE, 'readonly').objectStore(CONTENT_STORE).get(url),
    );
    return value instanceof Blob ? value : null;
}

export function sandboxPreviewProxyUrl(url: string, mode?: 'download' | 'inline' | 'listing'): string {
    const params = new URLSearchParams({ url });
    if (mode) params.set(mode, '1');
    return `${PROXY_PATH}?${params}`;
}

/** Downloads the current file from the sandbox through the same-origin proxy. Null once the sandbox is gone. */
export async function fetchSandboxFileContent(url: string): Promise<Blob | null> {
    const response = await fetch(sandboxPreviewProxyUrl(url, 'download'));
    if (response.status === 410) return null;
    if (!response.ok) throw new Error(`Failed to fetch sandbox file: ${response.status}`);
    const length = Number(response.headers.get('content-length'));
    if (Number.isFinite(length) && length > SANDBOX_FILE_MAX_BYTES) {
        await response.body?.cancel();
        throw new Error('Sandbox file too large to keep offline');
    }
    return response.blob();
}

/** Asks the proxy whether the sandbox still serves `url`. Unknown answers count as live. */
export async function probeSandboxPreview(url: string): Promise<'live' | 'expired'> {
    const response = await fetch(sandboxPreviewProxyUrl(url));
    if (!response.ok) return 'live';
    const json: unknown = await response.json();
    return typeof json === 'object' && json !== null && (json as { expired?: unknown }).expired === true
        ? 'expired'
        : 'live';
}

export function saveBlobAs(blob: Blob, fileName: string) {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
}
