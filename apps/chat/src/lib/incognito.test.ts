import { describe, expect, it } from 'vitest';

import { blankChatPath, hasIncognitoParam, isCommandHiddenInIncognito } from '#/lib/incognito.js';

describe('isCommandHiddenInIncognito', () => {
    it('hides commands that do not apply to an incognito chat', () => {
        expect(isCommandHiddenInIncognito('clear')).toBe(true);
        expect(isCommandHiddenInIncognito('settings')).toBe(true);
        expect(isCommandHiddenInIncognito('usage')).toBe(true);
    });

    it('keeps the commands that act on the chat', () => {
        expect(isCommandHiddenInIncognito('new')).toBe(false);
        expect(isCommandHiddenInIncognito('compact')).toBe(false);
    });
});

describe('hasIncognitoParam', () => {
    it('accepts the bare parameter next to others', () => {
        expect(hasIncognitoParam('?incognito')).toBe(true);
        expect(hasIncognitoParam('?embedded=1&incognito')).toBe(true);
    });

    it('is false without it', () => {
        expect(hasIncognitoParam('')).toBe(false);
        expect(hasIncognitoParam('?embedded=1')).toBe(false);
    });
});

describe('blankChatPath', () => {
    it('leaves a standalone normal chat without a query', () => {
        expect(blankChatPath('/chat-iframe', { embedded: false, incognito: false })).toBe('/chat-iframe');
    });

    it('writes incognito as a bare parameter', () => {
        expect(blankChatPath('/chat-iframe', { embedded: false, incognito: true })).toBe('/chat-iframe?incognito');
    });

    it('keeps the embedded hint in both modes', () => {
        expect(blankChatPath('/chat-iframe', { embedded: true, incognito: false })).toBe('/chat-iframe?embedded=1');
        expect(blankChatPath('/chat-iframe', { embedded: true, incognito: true })).toBe(
            '/chat-iframe?embedded=1&incognito',
        );
    });

    it('keeps the mini hint, with embedded, before incognito', () => {
        expect(blankChatPath('/chat-iframe', { embedded: true, mini: true, incognito: false })).toBe(
            '/chat-iframe?embedded=1&mini=1',
        );
        expect(blankChatPath('/chat-iframe', { embedded: false, mini: true, incognito: true })).toBe(
            '/chat-iframe?embedded=1&mini=1&incognito',
        );
    });
});
