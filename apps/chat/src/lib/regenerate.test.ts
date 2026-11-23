import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { describe, expect, it } from 'vitest';

import { getRegenerateTurn } from '#/lib/regenerate.js';

function user(id: string, parts: ChatMessage['parts'], turnId?: string): ChatMessage {
    return { id, role: 'user', parts, ...(turnId ? { metadata: { turnId } } : {}) };
}

function assistant(id: string, text: string, turnId?: string): ChatMessage {
    return {
        id,
        role: 'assistant',
        parts: [{ type: 'text', text, state: 'done' }],
        ...(turnId ? { metadata: { turnId } } : {}),
    };
}

describe('getRegenerateTurn', () => {
    it('resends the text of the latest user message', () => {
        const messages = [
            user('u1', [{ type: 'text', text: 'first' }]),
            assistant('a1', 'one'),
            user('u2', [{ type: 'text', text: 'second' }]),
            assistant('a2', 'two'),
        ];

        expect(getRegenerateTurn(messages)).toMatchObject({ text: 'second', files: [], message: 'second' });
    });

    it('names the replaced turn and hides it, leaving earlier turns alone', () => {
        const messages = [
            user('u1', [{ type: 'text', text: 'first' }], 't1'),
            assistant('a1', 'one', 't1'),
            user('u2', [{ type: 'text', text: 'second' }]),
            assistant('a2', 'two', 't2'),
            assistant('a3', 'more', 't2'),
        ];

        const turn = getRegenerateTurn(messages);
        expect(turn?.turnId).toBe('t2');
        expect(turn?.hiddenIds).toEqual(new Set(['u2', 'a2', 'a3']));
    });

    it('carries image parts as file content', () => {
        const messages = [
            user('u1', [
                { type: 'text', text: 'look' },
                { type: 'file', mediaType: 'image/png', url: 'data:image/png;base64,AA==', filename: 'a.png' },
            ]),
            assistant('a1', 'nice'),
        ];

        expect(getRegenerateTurn(messages)?.message).toEqual([
            { type: 'text', text: 'look' },
            { type: 'file', data: 'data:image/png;base64,AA==', mediaType: 'image/png', filename: 'a.png' },
        ]);
    });

    it('returns null without a user message to resend', () => {
        expect(getRegenerateTurn([assistant('a1', 'hi')])).toBeNull();
        expect(getRegenerateTurn([user('u1', [{ type: 'text', text: '  ' }])])).toBeNull();
    });
});
