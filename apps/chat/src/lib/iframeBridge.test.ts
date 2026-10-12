import { describe, expect, it } from 'vitest';

import {
    isHostComposeMessage,
    isHostFocusComposerMessage,
    isHostResetChatMessage,
    isHostSessionArchivedMessage,
} from '#/lib/iframeBridge.js';

describe('isHostFocusComposerMessage', () => {
    it('accepts the host focus-composer payload', () => {
        expect(isHostFocusComposerMessage({ source: 'firefly-web', type: 'focus-composer' })).toBe(true);
    });

    it('rejects unrelated messages', () => {
        expect(isHostFocusComposerMessage(null)).toBe(false);
        expect(isHostFocusComposerMessage({ source: 'firefly-chat', type: 'new-chat' })).toBe(false);
        expect(isHostFocusComposerMessage({ source: 'firefly-web', type: 'session' })).toBe(false);
    });
});

describe('isHostResetChatMessage', () => {
    it('accepts the host reset-chat payload', () => {
        expect(isHostResetChatMessage({ source: 'firefly-web', type: 'reset-chat' })).toBe(true);
    });

    it('rejects unrelated messages', () => {
        expect(isHostResetChatMessage(null)).toBe(false);
        expect(isHostResetChatMessage({ source: 'firefly-chat', type: 'new-chat' })).toBe(false);
        expect(isHostResetChatMessage({ source: 'firefly-web', type: 'focus-composer' })).toBe(false);
    });
});

describe('isHostSessionArchivedMessage', () => {
    it('accepts the host session-archived payload', () => {
        expect(isHostSessionArchivedMessage({ source: 'firefly-web', type: 'session-archived', sessionId: 's1' })).toBe(
            true,
        );
    });

    it('rejects unrelated messages', () => {
        expect(isHostSessionArchivedMessage(null)).toBe(false);
        expect(isHostSessionArchivedMessage({ source: 'firefly-web', type: 'focus-composer' })).toBe(false);
        expect(isHostSessionArchivedMessage({ source: 'firefly-web', type: 'session-archived' })).toBe(false);
        expect(
            isHostSessionArchivedMessage({ source: 'firefly-chat', type: 'session-archived', sessionId: 's1' }),
        ).toBe(false);
    });
});

describe('isHostComposeMessage', () => {
    it('accepts the host compose payload', () => {
        expect(isHostComposeMessage({ source: 'firefly-web', type: 'compose', tool: {} })).toBe(true);
        expect(
            isHostComposeMessage({ source: 'firefly-web', type: 'compose', tool: {}, prompt: 'hi', autoSend: true }),
        ).toBe(true);
    });

    it('rejects unrelated or malformed messages', () => {
        expect(isHostComposeMessage(null)).toBe(false);
        expect(isHostComposeMessage({ source: 'firefly-chat', type: 'compose', tool: {} })).toBe(false);
        expect(isHostComposeMessage({ source: 'firefly-web', type: 'compose', prompt: 1 })).toBe(false);
        expect(isHostComposeMessage({ source: 'firefly-web', type: 'compose', autoSend: 'yes' })).toBe(false);
    });
});
