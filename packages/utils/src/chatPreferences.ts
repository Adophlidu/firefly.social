/**
 * Device-local chat preferences, shared by the apps/web settings modal (writer) and the
 * apps/chat iframe (reader). Both are served from the same origin, so one localStorage key
 * reaches both documents; the iframe hears host writes through the `storage` event.
 */

/** Model tier a new chat starts on; apps/chat maps it to its current backend model id. */
export type ChatDefaultModel = 'smart' | 'balanced' | 'flash';

/** How live tool calls show until the run folds into Worked: all inline, or the newest one in a one-line window. */
export type ChatToolCallDisplay = 'expanded' | 'window';

export interface ChatPreferences {
    defaultModel: ChatDefaultModel;
    /** Composer model picker; off by default even outside production. */
    showModelSelector: boolean;
    /** Suggested follow-up chips under a settled reply. */
    followupSuggestions: boolean;
    /** Enter sends and Shift+Enter breaks a line; off flips it to ⌘/Ctrl+Enter to send. */
    enterToSend: boolean;
    /** In-app card when a reply settles while the user is elsewhere. */
    replyNotifications: boolean;
    toolCallDisplay: ChatToolCallDisplay;
}

export const CHAT_PREFERENCES_STORAGE_KEY = 'firefly-chat:preferences';

/** Fired on the writing document, which never receives its own `storage` event. */
export const CHAT_PREFERENCES_CHANGE_EVENT = 'firefly-chat-preferences';

export const DEFAULT_CHAT_PREFERENCES: Readonly<ChatPreferences> = Object.freeze({
    defaultModel: 'smart',
    showModelSelector: false,
    followupSuggestions: true,
    enterToSend: true,
    replyNotifications: true,
    toolCallDisplay: 'expanded',
});

const CHAT_DEFAULT_MODELS: readonly ChatDefaultModel[] = ['smart', 'balanced', 'flash'];
const CHAT_TOOL_CALL_DISPLAYS: readonly ChatToolCallDisplay[] = ['expanded', 'window'];

function resolveStorage(storage?: Storage): Storage | null {
    if (storage) return storage;
    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        // Storage access can throw (private browsing, blocked site data).
        return null;
    }
}

/** Fills missing or malformed fields with defaults, so a stale or hand-edited value never breaks the UI. */
export function parseChatPreferences(raw: string | null | undefined): ChatPreferences {
    if (!raw) return { ...DEFAULT_CHAT_PREFERENCES };

    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch {
        return { ...DEFAULT_CHAT_PREFERENCES };
    }
    if (typeof value !== 'object' || value === null) return { ...DEFAULT_CHAT_PREFERENCES };

    const record = value as Record<string, unknown>;
    const pickBoolean = (key: 'showModelSelector' | 'followupSuggestions' | 'enterToSend' | 'replyNotifications') =>
        typeof record[key] === 'boolean' ? record[key] : DEFAULT_CHAT_PREFERENCES[key];

    return {
        defaultModel: CHAT_DEFAULT_MODELS.includes(record.defaultModel as ChatDefaultModel)
            ? (record.defaultModel as ChatDefaultModel)
            : DEFAULT_CHAT_PREFERENCES.defaultModel,
        showModelSelector: pickBoolean('showModelSelector'),
        followupSuggestions: pickBoolean('followupSuggestions'),
        enterToSend: pickBoolean('enterToSend'),
        replyNotifications: pickBoolean('replyNotifications'),
        toolCallDisplay: CHAT_TOOL_CALL_DISPLAYS.includes(record.toolCallDisplay as ChatToolCallDisplay)
            ? (record.toolCallDisplay as ChatToolCallDisplay)
            : DEFAULT_CHAT_PREFERENCES.toolCallDisplay,
    };
}

export function readChatPreferencesRaw(storage?: Storage): string | null {
    try {
        return resolveStorage(storage)?.getItem(CHAT_PREFERENCES_STORAGE_KEY) ?? null;
    } catch {
        return null;
    }
}

export function readChatPreferences(storage?: Storage): ChatPreferences {
    return parseChatPreferences(readChatPreferencesRaw(storage));
}

/** Merges `patch` into the stored preferences and returns the result. */
export function writeChatPreferences(patch: Partial<ChatPreferences>, storage?: Storage): ChatPreferences {
    const next = { ...readChatPreferences(storage), ...patch };
    try {
        resolveStorage(storage)?.setItem(CHAT_PREFERENCES_STORAGE_KEY, JSON.stringify(next));
    } catch {
        // Ignore write failures (private mode, quota).
    }
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHAT_PREFERENCES_CHANGE_EVENT));
    return next;
}
