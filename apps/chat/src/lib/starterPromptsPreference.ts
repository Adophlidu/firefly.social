const STORAGE_KEY = 'firefly-chat:starter-prompts-dismissed';

function resolveStorage(storage?: Storage): Storage | null {
    if (storage) return storage;

    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        // Storage access can throw (private browsing, blocked site data).
        return null;
    }
}

/** Whether the user closed the blank-chat starter prompts. */
export function getStarterPromptsDismissed(storage?: Storage): boolean {
    try {
        return resolveStorage(storage)?.getItem(STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

export function setStarterPromptsDismissed(storage?: Storage): void {
    try {
        resolveStorage(storage)?.setItem(STORAGE_KEY, '1');
    } catch {
        // Not persisting only means the prompts come back on the next visit.
    }
}
