import { describe, expect, it } from 'vitest';

import {
    compactCommandMessageId,
    createCompactCommandMessage,
    isCompactCommandMessage,
    localCompactCommandMessageId,
} from '#/lib/compactCommand.js';

describe('compactCommand', () => {
    it("derives a stable id from the compaction's change id", () => {
        expect(compactCommandMessageId('chg-9')).toBe('command:compact:chg-9');
    });

    it('builds a /compact user row that is recognised as the command', () => {
        const message = createCompactCommandMessage(localCompactCommandMessageId());
        expect(message.role).toBe('user');
        expect(message.parts).toEqual([{ type: 'text', text: '/compact' }]);
        expect(message.metadata).toBeUndefined();
        expect(isCompactCommandMessage(message)).toBe(true);
        expect(isCompactCommandMessage({ id: 'evt-1:user', role: 'user', parts: [] })).toBe(false);
    });
});
