import { describe, expect, it } from 'vitest';

import { isHostFocusComposerMessage } from '#/lib/iframeBridge.js';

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
