import { type ClientToolInvocation, toUserClientToolInvocation } from '@dimensiondev/ui/userClientTools';

import { type ChatAttachmentDraft, MAX_CHAT_ATTACHMENTS } from '#/lib/chatAttachments.js';

const TEXT_KEY_PREFIX = 'firefly-chat:draft:';
const DB_NAME = 'firefly-chat-drafts';
const DB_VERSION = 1;
const ATTACHMENT_STORE = 'attachments';
// A blank chat has no session id until its first send.
const BLANK_CHAT_DRAFT_KEY = 'new';

export interface ComposerTextDraft {
    readonly text: string;
    readonly quote: string | null;
    readonly contextCard: ClientToolInvocation | null;
}

/** What IndexedDB keeps per file; the preview URL is rebuilt on restore. */
type StoredChatAttachment = Omit<ChatAttachmentDraft, 'previewUrl'>;

export function getComposerDraftKey(sessionId: string | null): string {
    return sessionId ?? BLANK_CHAT_DRAFT_KEY;
}

function isComposerTextDraftEmpty(draft: ComposerTextDraft): boolean {
    return !draft.text && !draft.quote && !draft.contextCard;
}

function resolveStorage(storage?: Storage): Storage | null {
    if (storage) return storage;

    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        // Storage access can throw (private browsing, blocked site data).
        return null;
    }
}

export function readComposerTextDraft(key: string, storage?: Storage): ComposerTextDraft | null {
    try {
        const raw = resolveStorage(storage)?.getItem(`${TEXT_KEY_PREFIX}${key}`);
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        const { text, quote, contextCard } = parsed as Record<string, unknown>;
        const draft: ComposerTextDraft = {
            text: typeof text === 'string' ? text : '',
            quote: typeof quote === 'string' && quote ? quote : null,
            contextCard: contextCard ? toUserClientToolInvocation(contextCard) : null,
        };
        return isComposerTextDraftEmpty(draft) ? null : draft;
    } catch {
        return null;
    }
}

/** An empty draft removes the entry, so sent or cleared composers leave nothing behind. */
export function writeComposerTextDraft(key: string, draft: ComposerTextDraft, storage?: Storage): void {
    try {
        const store = resolveStorage(storage);
        const storageKey = `${TEXT_KEY_PREFIX}${key}`;
        if (isComposerTextDraftEmpty(draft)) store?.removeItem(storageKey);
        else store?.setItem(storageKey, JSON.stringify(draft));
    } catch {
        // Quota exceeded or storage blocked; the draft just won't survive a reload.
    }
}

// Files go to IndexedDB: four 10 MB attachments would blow the ~5 MB localStorage quota.
let dbPromise: Promise<IDBDatabase> | null = null;

function openDraftDb(): Promise<IDBDatabase> {
    dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => request.result.createObjectStore(ATTACHMENT_STORE);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    }).catch((error: unknown) => {
        dbPromise = null;
        throw error;
    });
    return dbPromise;
}

async function runAttachmentRequest<T>(
    mode: IDBTransactionMode,
    build: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
    const db = await openDraftDb();
    return new Promise<T>((resolve, reject) => {
        const request = build(db.transaction(ATTACHMENT_STORE, mode).objectStore(ATTACHMENT_STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function isStoredChatAttachment(value: unknown): value is StoredChatAttachment {
    if (!value || typeof value !== 'object') return false;
    const file = value as Record<string, unknown>;
    return (
        typeof file.id === 'string' &&
        typeof file.filename === 'string' &&
        typeof file.mediaType === 'string' &&
        typeof file.size === 'number' &&
        file.bytes instanceof Uint8Array &&
        (file.artifactUrl === undefined || typeof file.artifactUrl === 'string') &&
        (file.uploadedArtifactId === undefined || typeof file.uploadedArtifactId === 'string')
    );
}

export async function readComposerAttachments(key: string): Promise<StoredChatAttachment[]> {
    try {
        const stored: unknown = await runAttachmentRequest('readonly', (store) => store.get(key));
        if (!Array.isArray(stored)) return [];
        return stored.filter(isStoredChatAttachment).slice(0, MAX_CHAT_ATTACHMENTS);
    } catch {
        return [];
    }
}

export async function writeComposerAttachments(key: string, files: readonly ChatAttachmentDraft[]): Promise<void> {
    try {
        if (!files.length) {
            await runAttachmentRequest('readwrite', (store) => store.delete(key));
            return;
        }
        const stored: StoredChatAttachment[] = files.map(
            ({ id, filename, mediaType, bytes, size, artifactUrl, uploadedArtifactId }) => ({
                id,
                filename,
                mediaType,
                bytes,
                size,
                ...(artifactUrl ? { artifactUrl } : {}),
                ...(uploadedArtifactId ? { uploadedArtifactId } : {}),
            }),
        );
        await runAttachmentRequest('readwrite', (store) => store.put(stored, key));
    } catch {
        // IndexedDB unavailable or over quota; attachments just won't survive a reload.
    }
}

export function restoreChatAttachment(file: StoredChatAttachment): ChatAttachmentDraft {
    const blob = new Blob([file.bytes as Uint8Array<ArrayBuffer>], { type: file.mediaType });
    return { ...file, previewUrl: URL.createObjectURL(blob) };
}
