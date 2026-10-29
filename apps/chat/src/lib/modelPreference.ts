import { type ChatModelId, DEFAULT_CHAT_MODEL_ID, parseChatModelId } from '#/lib/models.js';

const STORAGE_KEY_PREFIX = 'firefly-chat:model:';

function resolveStorage(storage?: Storage): Storage | null {
    if (storage) return storage;

    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        // Storage access can throw (private browsing, blocked site data).
        return null;
    }
}

/** Reads the model previously picked for `sessionId`, or `fallback` if none was stored. */
export function getStoredModelId(
    sessionId: string,
    storage?: Storage,
    fallback: ChatModelId = DEFAULT_CHAT_MODEL_ID,
): ChatModelId {
    const store = resolveStorage(storage);
    const key = `${STORAGE_KEY_PREFIX}${sessionId}`;
    const raw = store?.getItem(key);
    const parsed = raw ? parseChatModelId(raw) : null;
    if (!raw) return fallback;
    if (!parsed) {
        store?.setItem(key, DEFAULT_CHAT_MODEL_ID);
        return DEFAULT_CHAT_MODEL_ID;
    }
    if (store && raw !== parsed) store.setItem(key, parsed);
    return parsed;
}

/** Persists the model picked for `sessionId`, so switching away and back restores it. */
export function setStoredModelId(sessionId: string, modelId: ChatModelId, storage?: Storage): void {
    resolveStorage(storage)?.setItem(`${STORAGE_KEY_PREFIX}${sessionId}`, modelId);
}
