import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { describe, expect, it } from 'vitest';

import { createClearCommandMessage } from '#/lib/clearCommand.js';
import { getInputHistory } from '#/lib/inputHistory.js';

function user(id: string, text: string, extra: ChatMessage['parts'] = []): ChatMessage {
    return { id, role: 'user', parts: [...(text ? [{ type: 'text' as const, text }] : []), ...extra] };
}

function assistant(id: string, text: string): ChatMessage {
    return { id, role: 'assistant', parts: [{ type: 'text', text }] };
}

describe('getInputHistory', () => {
    it('lists the typed text newest first and skips replies', () => {
        const messages = [user('1', 'first'), assistant('2', 'reply'), user('3', '  second\nline  ')];
        expect(getInputHistory(messages)).toEqual(['second\nline', 'first']);
    });

    it('skips session commands, turns without text and an adjacent repeat', () => {
        const messages = [
            user('1', 'again'),
            user('2', 'again'),
            createClearCommandMessage('command:clear:x', 'complete'),
            user('3', '', [{ type: 'file', mediaType: 'image/png', url: 'https://x/a.png' }]),
            user('4', 'last'),
        ];
        expect(getInputHistory(messages)).toEqual(['last', 'again']);
    });

    it('stops at the limit, keeping the newest', () => {
        const messages = Array.from({ length: 5 }, (_, i) => user(String(i), `q${i}`));
        expect(getInputHistory(messages, 3)).toEqual(['q4', 'q3', 'q2']);
    });
});
