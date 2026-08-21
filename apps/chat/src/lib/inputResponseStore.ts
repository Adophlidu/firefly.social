/**
 * HITL answers are projected only as `client.input.responded`, which eve does
 * not persist in session history. Remember them locally so a refresh can still
 * render the selected option on an `ask_question` card.
 */

export interface StoredInputResponse {
    readonly optionId?: string;
    readonly text?: string;
}

const STORAGE_KEY = 'firefly-chat:input-responses';

function resolveStorage(storage?: Storage): Storage | null {
    if (storage) return storage;

    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        return null;
    }
}

function readAll(store: Storage | null): Record<string, StoredInputResponse> {
    if (!store) return {};
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return {};

    try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        return parsed as Record<string, StoredInputResponse>;
    } catch {
        return {};
    }
}

export function getStoredInputResponse(requestId: string, storage?: Storage): StoredInputResponse | undefined {
    const stored = readAll(resolveStorage(storage))[requestId];
    if (!stored || typeof stored !== 'object') return undefined;
    const optionId = typeof stored.optionId === 'string' ? stored.optionId : undefined;
    const text = typeof stored.text === 'string' ? stored.text : undefined;
    if (!optionId && !text) return undefined;
    return { optionId, text };
}

export function rememberInputResponse(
    response: { requestId: string; optionId?: string; text?: string },
    storage?: Storage,
): void {
    const store = resolveStorage(storage);
    if (!store || !response.requestId) return;
    const next = {
        ...readAll(store),
        [response.requestId]: {
            ...(response.optionId ? { optionId: response.optionId } : {}),
            ...(response.text ? { text: response.text } : {}),
        },
    };
    store.setItem(STORAGE_KEY, JSON.stringify(next));
}
