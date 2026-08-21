import { describe, expect, it } from 'vitest';

import { isHostFocusComposerMessage, isHostSessionArchivedMessage } from '#/lib/iframeBridge.js';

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
