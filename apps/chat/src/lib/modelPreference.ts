import { type ChatModelId, DEFAULT_CHAT_MODEL_ID, isChatModelId } from '#/lib/models.js';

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

/** Reads the model previously picked for `sessionId`, or the app default if none was stored. */
export function getStoredModelId(sessionId: string, storage?: Storage): ChatModelId {
    const raw = resolveStorage(storage)?.getItem(`${STORAGE_KEY_PREFIX}${sessionId}`);
    return raw && isChatModelId(raw) ? raw : DEFAULT_CHAT_MODEL_ID;
}

/** Persists the model picked for `sessionId`, so switching away and back restores it. */
export function setStoredModelId(sessionId: string, modelId: ChatModelId, storage?: Storage): void {
    resolveStorage(storage)?.setItem(`${STORAGE_KEY_PREFIX}${sessionId}`, modelId);
}
