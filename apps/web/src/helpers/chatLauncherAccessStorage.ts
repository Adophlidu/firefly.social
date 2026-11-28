/**
 * Whether the signed-in account had Firefly AI access the last time its quota was seen, so the
 * dock's Firefly AI launcher can show on page load without waiting for the quota request. One key
 * for the last account only: another account's UID reads as "unknown", never as its value.
 */
export const CHAT_LAUNCHER_ACCESS_STORAGE_KEY = 'firefly-chat-launcher-access';

interface StoredChatLauncherAccess {
    uid: string;
    hasAccess: boolean;
}

function isStoredChatLauncherAccess(value: unknown): value is StoredChatLauncherAccess {
    if (!value || typeof value !== 'object') return false;
    const { uid, hasAccess } = value as Record<string, unknown>;
    return typeof uid === 'string' && typeof hasAccess === 'boolean';
}

/** The remembered access of this account; `undefined` when unknown (other account, none, unreadable). */
export function readChatLauncherAccess(uid: string): boolean | undefined {
    try {
        const raw = window.localStorage.getItem(CHAT_LAUNCHER_ACCESS_STORAGE_KEY);
        if (!raw) return undefined;
        const value: unknown = JSON.parse(raw);
        if (!isStoredChatLauncherAccess(value) || value.uid !== uid) return undefined;
        return value.hasAccess;
    } catch {
        return undefined;
    }
}

/** Remember this account's access, replacing whatever account was remembered before. */
export function writeChatLauncherAccess(uid: string, hasAccess: boolean) {
    try {
        const value: StoredChatLauncherAccess = { uid, hasAccess };
        window.localStorage.setItem(CHAT_LAUNCHER_ACCESS_STORAGE_KEY, JSON.stringify(value));
    } catch {
        // Storage unavailable (private mode, quota, SSR): the launcher waits for the quota instead.
    }
}

/** Forget this account's remembered access, leaving any other account's record untouched. */
export function clearChatLauncherAccess(uid: string) {
    try {
        const raw = window.localStorage.getItem(CHAT_LAUNCHER_ACCESS_STORAGE_KEY);
        if (!raw) return;
        const value: unknown = JSON.parse(raw);
        if (isStoredChatLauncherAccess(value) && value.uid === uid) {
            window.localStorage.removeItem(CHAT_LAUNCHER_ACCESS_STORAGE_KEY);
        }
    } catch {
        // Storage unavailable (private mode, SSR): nothing to clear.
    }
}
