/**
 * Device-local chat preferences, shared by the apps/web settings modal (writer) and the
 * apps/chat iframe (reader). Both are served from the same origin, so one localStorage key
 * reaches both documents; the iframe hears host writes through the `storage` event.
 */

/** Model tier a new chat starts on; apps/chat maps it to its current backend model id. */
export type ChatDefaultModel = 'smart' | 'balanced' | 'flash';

/** How live tool calls show until the run folds into Worked: all inline, or the newest one in a one-line window. */
export type ChatToolCallDisplay = 'expanded' | 'window';

/**
 * How a reply's work shows. `minimal` hides reasoning and tool calls: a breathing dot while the
 * model thinks, a spinner while a tool runs, then only the reply. `detailed` shows the activity
 * timeline and folds it into Worked when the reply settles.
 */
export type ChatActivityDisplay = 'minimal' | 'detailed';

/**
 * The language the assistant writes a reply in. `markdown` is prose with
 * `firefly-ui` card comments; `openui` is prose with OpenUI programs the client
 * renders as layout blocks. It is sent with each turn, so it applies from the
 * next reply on; earlier replies keep the format they were written in.
 */
export type ChatResponseFormat = 'markdown' | 'openui';

/** Per-turn request header carrying {@link ChatResponseFormat} to the agent backend. */
export const CHAT_RESPONSE_FORMAT_HEADER = 'x-firefly-response-format';

/** Typeface for the chat chrome, or for assistant replies. */
export type ChatFont = 'system' | 'inter' | 'serif';

/** Body size of the conversation. `medium` is the size the chat ships with. */
export type ChatTranscriptTextSize = 'small' | 'medium' | 'large';

/** `system` follows the device; `reduce` keeps motion off; `full` plays it anyway. */
export type ChatMotion = 'system' | 'reduce' | 'full';

/** Width of the conversation column. `default` is the column the chat ships with. */
export type ChatTranscriptWidth = 'narrow' | 'default' | 'wide';

/** Pixel size of fenced code. `12` is the size code blocks ship with. */
export type ChatCodeFontSize = '12' | '13' | '14' | '16';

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
    activityDisplay: ChatActivityDisplay;
    /** Only applies to the `detailed` {@link activityDisplay}. */
    toolCallDisplay: ChatToolCallDisplay;
    responseFormat: ChatResponseFormat;
    /** Menus, the composer, and the user's own messages. */
    interfaceFont: ChatFont;
    /** Assistant replies. Independent of {@link interfaceFont}. */
    responseFont: ChatFont;
    transcriptTextSize: ChatTranscriptTextSize;
    motion: ChatMotion;
    transcriptWidth: ChatTranscriptWidth;
    /**
     * Family name of a monospace font installed on this device, or `''` for the
     * built-in code stack. Never a font stack: callers quote it themselves.
     */
    codeFont: string;
    codeFontSize: ChatCodeFontSize;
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
    activityDisplay: 'minimal',
    toolCallDisplay: 'expanded',
    responseFormat: 'markdown',
    interfaceFont: 'system',
    responseFont: 'system',
    transcriptTextSize: 'medium',
    motion: 'system',
    transcriptWidth: 'default',
    codeFont: '',
    codeFontSize: '12',
});

/** What a code block uses until the user names their own monospace font. */
export const CHAT_DEFAULT_CODE_FONT_STACK =
    "'SF Mono', 'JetBrains Mono', 'Fira Code', Consolas, 'Liberation Mono', Menlo, Courier, 'PingFang SC', 'Microsoft YaHei'";

const CHAT_MONO_FONT_FALLBACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const CHAT_DEFAULT_MODELS: readonly ChatDefaultModel[] = ['smart', 'balanced', 'flash'];
const CHAT_ACTIVITY_DISPLAYS: readonly ChatActivityDisplay[] = ['minimal', 'detailed'];
const CHAT_TOOL_CALL_DISPLAYS: readonly ChatToolCallDisplay[] = ['expanded', 'window'];
const CHAT_RESPONSE_FORMATS: readonly ChatResponseFormat[] = ['markdown', 'openui'];
const CHAT_FONTS: readonly ChatFont[] = ['system', 'inter', 'serif'];
const CHAT_TRANSCRIPT_TEXT_SIZES: readonly ChatTranscriptTextSize[] = ['small', 'medium', 'large'];
const CHAT_MOTIONS: readonly ChatMotion[] = ['system', 'reduce', 'full'];
const CHAT_TRANSCRIPT_WIDTHS: readonly ChatTranscriptWidth[] = ['narrow', 'default', 'wide'];
const CHAT_CODE_FONT_SIZES: readonly ChatCodeFontSize[] = ['12', '13', '14', '16'];

/** A font family name: letters and digits, plus spaces and the punctuation real family names use. */
const CODE_FONT_NAME = /^[\p{L}\p{N}][\p{L}\p{N} .+-]*$/u;

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return allowed.includes(value as T) ? (value as T) : fallback;
}

/**
 * A monospace family name safe to drop into a CSS `font-family`, or `''`.
 * Quotes, semicolons and other CSS are rejected so a stored value cannot restyle the page.
 */
export function sanitizeChatCodeFont(value: string): string {
    const trimmed = value.trim().replace(/\s+/g, ' ');
    if (!trimmed || trimmed.length > 64 || !CODE_FONT_NAME.test(trimmed)) return '';
    return trimmed;
}

/** `"Name", <mono fallback>` for a sanitized family, or `null` when the user has not set one. */
export function chatCodeFontStack(value: string): string | null {
    const name = sanitizeChatCodeFont(value);
    if (!name) return null;
    return `"${name}", ${CHAT_MONO_FONT_FALLBACK}`;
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
        defaultModel: pick(record.defaultModel, CHAT_DEFAULT_MODELS, DEFAULT_CHAT_PREFERENCES.defaultModel),
        showModelSelector: pickBoolean('showModelSelector'),
        followupSuggestions: pickBoolean('followupSuggestions'),
        enterToSend: pickBoolean('enterToSend'),
        replyNotifications: pickBoolean('replyNotifications'),
        activityDisplay: pick(record.activityDisplay, CHAT_ACTIVITY_DISPLAYS, DEFAULT_CHAT_PREFERENCES.activityDisplay),
        toolCallDisplay: pick(
            record.toolCallDisplay,
            CHAT_TOOL_CALL_DISPLAYS,
            DEFAULT_CHAT_PREFERENCES.toolCallDisplay,
        ),
        responseFormat: pick(record.responseFormat, CHAT_RESPONSE_FORMATS, DEFAULT_CHAT_PREFERENCES.responseFormat),
        interfaceFont: pick(record.interfaceFont, CHAT_FONTS, DEFAULT_CHAT_PREFERENCES.interfaceFont),
        responseFont: pick(record.responseFont, CHAT_FONTS, DEFAULT_CHAT_PREFERENCES.responseFont),
        transcriptTextSize: pick(
            record.transcriptTextSize,
            CHAT_TRANSCRIPT_TEXT_SIZES,
            DEFAULT_CHAT_PREFERENCES.transcriptTextSize,
        ),
        motion: pick(record.motion, CHAT_MOTIONS, DEFAULT_CHAT_PREFERENCES.motion),
        transcriptWidth: pick(record.transcriptWidth, CHAT_TRANSCRIPT_WIDTHS, DEFAULT_CHAT_PREFERENCES.transcriptWidth),
        codeFont: sanitizeChatCodeFont(typeof record.codeFont === 'string' ? record.codeFont : ''),
        codeFontSize: pick(record.codeFontSize, CHAT_CODE_FONT_SIZES, DEFAULT_CHAT_PREFERENCES.codeFontSize),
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
    const next = {
        ...readChatPreferences(storage),
        ...patch,
        ...(patch.codeFont !== undefined ? { codeFont: sanitizeChatCodeFont(patch.codeFont) } : {}),
    };
    try {
        resolveStorage(storage)?.setItem(CHAT_PREFERENCES_STORAGE_KEY, JSON.stringify(next));
    } catch {
        // Ignore write failures (private mode, quota).
    }

    if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHAT_PREFERENCES_CHANGE_EVENT));
    return next;
}
