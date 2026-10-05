import type { MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import {
    clearCommandMessageId,
    createClearCommandMessage,
    isClearCommandMessage,
    localClearCommandMessageId,
} from '#/lib/clearCommand.js';

type ContextClearedEvent = Extract<MessageStreamEvent, { type: 'context.cleared' }>;

function cleared(id: string | undefined): ContextClearedEvent {
    return {
        type: 'context.cleared',
        data: { sequence: 4, sessionId: 's1', turnId: 't3' },
        meta: { at: '2026-10-05T03:41:00.000Z', id },
    } as ContextClearedEvent;
}

describe('clearCommand', () => {
    it('derives a stable id from the event, falling back to turn and sequence', () => {
        expect(clearCommandMessageId(cleared('evt-9'))).toBe('command:clear:evt-9');
        expect(clearCommandMessageId(cleared(undefined))).toBe('command:clear:t3:4');
    });

    it('builds a /clear user row that is recognised as the command', () => {
        const message = createClearCommandMessage(localClearCommandMessageId());
        expect(message.role).toBe('user');
        expect(message.parts).toEqual([{ type: 'text', text: '/clear' }]);
        expect(message.metadata).toBeUndefined();
        expect(isClearCommandMessage(message)).toBe(true);
        expect(isClearCommandMessage({ id: 'evt-1:user', role: 'user', parts: [] })).toBe(false);
    });
});
