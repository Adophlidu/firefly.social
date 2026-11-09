import { describe, expect, it } from 'vitest';

import { blankChatPath, hasIncognitoParam } from '#/lib/incognito.js';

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
});
