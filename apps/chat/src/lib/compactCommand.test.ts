import type { MessageStreamEvent } from 'eve/client';
import { describe, expect, it } from 'vitest';

import {
    compactCommandMessageId,
    createCompactCommandMessage,
    isCompactCommandMessage,
    localCompactCommandMessageId,
} from '#/lib/compactCommand.js';

type CompactionCompletedEvent = Extract<MessageStreamEvent, { type: 'compaction.completed' }>;

function completed(id: string | undefined): CompactionCompletedEvent {
    return {
        type: 'compaction.completed',
        data: { modelId: 'm', sequence: 4, sessionId: 's1', stepIndex: 0, turnId: 't3' },
        meta: { at: '2026-10-05T03:41:00.000Z', id },
    } as CompactionCompletedEvent;
}

describe('compactCommand', () => {
    it('derives a stable id from the event, falling back to turn and sequence', () => {
        expect(compactCommandMessageId(completed('evt-9'))).toBe('command:compact:evt-9');
        expect(compactCommandMessageId(completed(undefined))).toBe('command:compact:t3:4');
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
