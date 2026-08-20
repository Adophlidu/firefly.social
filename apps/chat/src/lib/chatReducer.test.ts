import { describe, expect, it } from 'vitest';

import { createChatReducer } from '#/lib/chatReducer.js';

const meta = { at: '2026-01-01T00:00:00.000Z', id: 'evt-1' };

describe('createChatReducer', () => {
    it('drops projected messages when the session history is cleared', () => {
        const reducer = createChatReducer();
        const withUser = reducer.reduce(reducer.initial(), {
            type: 'message.received',
            data: { message: 'hello', sequence: 0, turnId: 'turn-1' },
            meta,
        });
        expect(withUser.messages).toHaveLength(1);

        const cleared = reducer.reduce(withUser, {
            type: 'context.cleared',
            data: { sequence: 1, sessionId: 'ses-1', turnId: 'turn-1' },
            meta: { ...meta, id: 'evt-2' },
        });
        expect(cleared.messages).toEqual([]);
    });

    it('projects messages that arrive after a clear', () => {
        const reducer = createChatReducer();
        const afterClear = reducer.reduce(reducer.initial(), {
            type: 'context.cleared',
            data: { sequence: 1, sessionId: 'ses-1', turnId: 'turn-1' },
            meta,
        });
        const next = reducer.reduce(afterClear, {
            type: 'message.received',
            data: { message: 'again', sequence: 2, turnId: 'turn-2' },
            meta: { ...meta, id: 'evt-2' },
        });
        expect(next.messages).toHaveLength(1);
        expect(next.messages[0]?.parts).toEqual([{ state: 'done', text: 'again', type: 'text' }]);
    });
});
