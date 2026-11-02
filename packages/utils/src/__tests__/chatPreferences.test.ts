import { describe, expect, it } from 'vitest';

import {
    CHAT_PREFERENCES_STORAGE_KEY,
    DEFAULT_CHAT_PREFERENCES,
    parseChatPreferences,
    readChatPreferences,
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
            defaultModel: 'flash',
            showModelSelector: false,
            enterToSend: false,
            followupSuggestions: true,
            replyNotifications: true,
            toolCallDisplay: 'expanded',
        });
    });

    it('rejects an unknown model tier', () => {
        expect(parseChatPreferences(JSON.stringify({ defaultModel: 'gpt-6' })).defaultModel).toBe('smart');
    });

    it('keeps a known tool call display and rejects an unknown one', () => {
        expect(parseChatPreferences(JSON.stringify({ toolCallDisplay: 'window' })).toolCallDisplay).toBe('window');
        expect(parseChatPreferences(JSON.stringify({ toolCallDisplay: 'grid' })).toolCallDisplay).toBe('expanded');
    });
});

describe('writeChatPreferences', () => {
    it('merges a patch into what is already stored', () => {
        const storage = createMemoryStorage();

        writeChatPreferences({ defaultModel: 'balanced' }, storage);
        const next = writeChatPreferences({ replyNotifications: false }, storage);

        expect(next).toEqual({ ...DEFAULT_CHAT_PREFERENCES, defaultModel: 'balanced', replyNotifications: false });
        expect(readChatPreferences(storage)).toEqual(next);
        expect(JSON.parse(storage.getItem(CHAT_PREFERENCES_STORAGE_KEY) ?? '')).toEqual(next);
    });
});
