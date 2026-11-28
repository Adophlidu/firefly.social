/// @vitest-environment jsdom

import { afterEach, describe, expect, test, vi } from 'vitest';

import {
    CHAT_LAUNCHER_ACCESS_STORAGE_KEY,
    clearChatLauncherAccess,
    readChatLauncherAccess,
    writeChatLauncherAccess,
} from '#/helpers/chatLauncherAccessStorage.js';

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('chatLauncherAccessStorage', () => {
    test('reads back what was written for the same account', () => {
        writeChatLauncherAccess('uid-1', true);
        expect(readChatLauncherAccess('uid-1')).toBe(true);

        writeChatLauncherAccess('uid-1', false);
        expect(readChatLauncherAccess('uid-1')).toBe(false);
    });

    test('keeps one small record of the last account', () => {
        writeChatLauncherAccess('uid-1', true);

        expect(JSON.parse(window.localStorage.getItem(CHAT_LAUNCHER_ACCESS_STORAGE_KEY) ?? '')).toEqual({
            uid: 'uid-1',
            hasAccess: true,
        });
    });

    test("never hands one account another account's value", () => {
        writeChatLauncherAccess('uid-1', true);

        expect(readChatLauncherAccess('uid-2')).toBeUndefined();

        writeChatLauncherAccess('uid-2', false);
        expect(readChatLauncherAccess('uid-1')).toBeUndefined();
        expect(readChatLauncherAccess('uid-2')).toBe(false);
    });

    test('is unknown when nothing was stored', () => {
        expect(readChatLauncherAccess('uid-1')).toBeUndefined();
    });

    test.each([
        ['not JSON', '{'],
        ['the wrong shape', JSON.stringify({ uid: 'uid-1', hasAccess: 'yes' })],
        ['a bare value', 'true'],
        ['null', 'null'],
    ])('is unknown when the stored value is %s', (_label, raw) => {
        window.localStorage.setItem(CHAT_LAUNCHER_ACCESS_STORAGE_KEY, raw);

        expect(readChatLauncherAccess('uid-1')).toBeUndefined();
    });

    test('clears the stored value only for the matching account', () => {
        writeChatLauncherAccess('uid-1', true);

        clearChatLauncherAccess('uid-2');
        expect(readChatLauncherAccess('uid-1')).toBe(true);

        clearChatLauncherAccess('uid-1');
        expect(readChatLauncherAccess('uid-1')).toBeUndefined();
        expect(window.localStorage.getItem(CHAT_LAUNCHER_ACCESS_STORAGE_KEY)).toBeNull();
    });

    test('swallows storage that throws', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('denied');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('quota');
        });
        vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
            throw new Error('denied');
        });

        expect(() => writeChatLauncherAccess('uid-1', true)).not.toThrow();
        expect(() => clearChatLauncherAccess('uid-1')).not.toThrow();
        expect(readChatLauncherAccess('uid-1')).toBeUndefined();
    });
});
