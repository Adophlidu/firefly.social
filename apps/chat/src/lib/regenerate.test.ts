import type { EveMessage } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { getRegenerateTurn } from '#/lib/regenerate.js';

function user(id: string, parts: EveMessage['parts']): EveMessage {
    return { id, role: 'user', parts };
}

function assistant(id: string, text: string): EveMessage {
    return { id, role: 'assistant', parts: [{ type: 'text', text, state: 'done' }] };
}

describe('getRegenerateTurn', () => {
    it('resends the text of the latest user message', () => {
        const messages = [
            user('u1', [{ type: 'text', text: 'first' }]),
            assistant('a1', 'one'),
            user('u2', [{ type: 'text', text: 'second' }]),
            assistant('a2', 'two'),
        ];

        expect(getRegenerateTurn(messages)).toEqual({ text: 'second', files: [], message: 'second' });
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
