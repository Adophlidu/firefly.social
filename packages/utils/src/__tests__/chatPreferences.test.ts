import { describe, expect, it } from 'vitest';

import {
    chatCodeFontStack,
    chatFireflyCardsShown,
    CHAT_PREFERENCES_STORAGE_KEY,
    DEFAULT_CHAT_PREFERENCES,
    parseChatPreferences,
    readChatPreferences,
    sanitizeChatCodeFont,
    writeChatPreferences,
} from '../chatPreferences';

function createMemoryStorage(): Storage {
    const map = new Map<string, string>();
    return {
        get length() {
            return map.size;
        },
        clear: () => map.clear(),
        getItem: (key) => map.get(key) ?? null,
        key: (index) => [...map.keys()][index] ?? null,
        removeItem: (key) => void map.delete(key),
        setItem: (key, value) => void map.set(key, value),
    };
}

describe('parseChatPreferences', () => {
    it('keeps openui as the reply format unless a known one is stored', () => {
        expect(parseChatPreferences(null).responseFormat).toBe('openui');
        expect(parseChatPreferences(JSON.stringify({ responseFormat: 'markdown' })).responseFormat).toBe('markdown');
        expect(parseChatPreferences(JSON.stringify({ responseFormat: 'html' })).responseFormat).toBe('openui');
    });

    it('keeps OpenUI cards on unless a boolean says otherwise', () => {
        expect(parseChatPreferences(null).openUiCards).toBe(true);
        expect(parseChatPreferences(JSON.stringify({ openUiCards: false })).openUiCards).toBe(false);
        expect(parseChatPreferences(JSON.stringify({ openUiCards: 'off' })).openUiCards).toBe(true);
    });

    it('returns the defaults for a missing or non-JSON value', () => {
        expect(parseChatPreferences(null)).toEqual(DEFAULT_CHAT_PREFERENCES);
        expect(parseChatPreferences('not json')).toEqual(DEFAULT_CHAT_PREFERENCES);
        expect(parseChatPreferences('42')).toEqual(DEFAULT_CHAT_PREFERENCES);
    });

    it('keeps valid fields and falls back per field for malformed ones', () => {
        const parsed = parseChatPreferences(
            JSON.stringify({ defaultModel: 'flash', enterToSend: false, followupSuggestions: 'no', extra: 1 }),
        );

        expect(parsed).toEqual({
            ...DEFAULT_CHAT_PREFERENCES,
            defaultModel: 'flash',
            enterToSend: false,
        });
    });

    it('keeps appearance choices and drops a code font that could change other CSS', () => {
        const parsed = parseChatPreferences(
            JSON.stringify({
                interfaceFont: 'serif',
                responseFont: 'inter',
                transcriptTextSize: 'large',
                motion: 'reduce',
                transcriptWidth: 'wide',
                codeFont: 'JetBrains Mono',
                codeFontSize: '14',
            }),
        );

        expect(parsed).toMatchObject({
            interfaceFont: 'serif',
            responseFont: 'inter',
            transcriptTextSize: 'large',
            motion: 'reduce',
            transcriptWidth: 'wide',
            codeFont: 'JetBrains Mono',
            codeFontSize: '14',
        });
        expect(parseChatPreferences(JSON.stringify({ interfaceFont: 'comic' })).interfaceFont).toBe('system');
        expect(parseChatPreferences(JSON.stringify({ codeFontSize: '18' })).codeFontSize).toBe('12');
        expect(parseChatPreferences(JSON.stringify({ codeFont: 'Mono"; color: red' })).codeFont).toBe('');
    });

    it('rejects an unknown model tier', () => {
        expect(parseChatPreferences(JSON.stringify({ defaultModel: 'gpt-6' })).defaultModel).toBe('smart');
    });
});

describe('chatFireflyCardsShown', () => {
    it('hides Firefly cards only for the OpenUI format with its cards off', () => {
        expect(chatFireflyCardsShown({ responseFormat: 'openui', openUiCards: false })).toBe(false);
        expect(chatFireflyCardsShown({ responseFormat: 'openui', openUiCards: true })).toBe(true);
        expect(chatFireflyCardsShown({ responseFormat: 'markdown', openUiCards: false })).toBe(true);
    });
});

describe('replyActivity', () => {
    it('defaults to minimal and keeps a known value', () => {
        expect(DEFAULT_CHAT_PREFERENCES.replyActivity).toBe('minimal');
        expect(parseChatPreferences(JSON.stringify({ replyActivity: 'compact' })).replyActivity).toBe('compact');
        expect(parseChatPreferences(JSON.stringify({ replyActivity: 'detailed' })).replyActivity).toBe('detailed');
        expect(parseChatPreferences(JSON.stringify({ replyActivity: 'verbose' })).replyActivity).toBe('minimal');
    });

    it('carries over the older activity and tool call display fields', () => {
        const legacy = (value: object) => parseChatPreferences(JSON.stringify(value)).replyActivity;
        expect(legacy({ activityDisplay: 'minimal', toolCallDisplay: 'window' })).toBe('minimal');
        expect(legacy({ activityDisplay: 'detailed', toolCallDisplay: 'window' })).toBe('compact');
        expect(legacy({ activityDisplay: 'detailed', toolCallDisplay: 'expanded' })).toBe('detailed');
        expect(legacy({ activityDisplay: 'detailed' })).toBe('detailed');
        expect(legacy({ replyActivity: 'minimal', activityDisplay: 'detailed' })).toBe('minimal');
    });

    it('drops the older fields on the next write', () => {
        const storage = createMemoryStorage();
        storage.setItem(
            CHAT_PREFERENCES_STORAGE_KEY,
            JSON.stringify({ activityDisplay: 'detailed', toolCallDisplay: 'window' }),
        );

        writeChatPreferences({ enterToSend: false }, storage);

        const stored = JSON.parse(storage.getItem(CHAT_PREFERENCES_STORAGE_KEY) ?? '');
        expect(stored.replyActivity).toBe('compact');
        expect(stored).not.toHaveProperty('activityDisplay');
        expect(stored).not.toHaveProperty('toolCallDisplay');
    });
});

describe('sanitizeChatCodeFont', () => {
    it('keeps a family name and rejects CSS', () => {
        expect(sanitizeChatCodeFont('  JetBrains   Mono  ')).toBe('JetBrains Mono');
        expect(sanitizeChatCodeFont('Source Code Pro')).toBe('Source Code Pro');
        expect(sanitizeChatCodeFont('思源等宽')).toBe('思源等宽');
        expect(sanitizeChatCodeFont('')).toBe('');
        expect(sanitizeChatCodeFont('Mono"; background: url(javascript:alert(1))')).toBe('');
        expect(sanitizeChatCodeFont('a'.repeat(65))).toBe('');
        expect(chatCodeFontStack('JetBrains Mono')).toBe(
            '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        );
        expect(chatCodeFontStack('')).toBeNull();
    });
});

describe('writeChatPreferences', () => {
    it('merges a patch into what is already stored', () => {
        const storage = createMemoryStorage();

        writeChatPreferences({ defaultModel: 'balanced' }, storage);
        const next = writeChatPreferences({ replyNotifications: false }, storage);

        expect(next).toEqual({ ...DEFAULT_CHAT_PREFERENCES, defaultModel: 'balanced', replyNotifications: false });
        expect(writeChatPreferences({ codeFont: 'Mono; color: red' }, storage).codeFont).toBe('');
        expect(readChatPreferences(storage)).toEqual(next);
        expect(JSON.parse(storage.getItem(CHAT_PREFERENCES_STORAGE_KEY) ?? '')).toEqual(next);
    });
});
