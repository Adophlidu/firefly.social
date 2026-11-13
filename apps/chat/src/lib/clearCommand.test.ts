import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { describe, expect, it } from 'vitest';

import {
    clearCommandMessageId,
    createClearCommandMessage,
    isClearCommandMessage,
    localClearCommandMessageId,
    resolveThinkingPlacementAfterClear,
} from '#/lib/clearCommand.js';
import { createCompactCommandMessage } from '#/lib/compactCommand.js';

describe('clearCommand', () => {
    it("derives a stable id from the clear's change id", () => {
        expect(clearCommandMessageId('chg-9')).toBe('command:clear:chg-9');
    });

    it('builds a /clear user row that is recognised as the command', () => {
        const message = createClearCommandMessage(localClearCommandMessageId());
        expect(message.role).toBe('user');
        expect(message.parts).toEqual([{ type: 'text', text: '/clear' }]);
        expect(message.metadata).toBeUndefined();
        expect(isClearCommandMessage(message)).toBe(true);
        expect(isClearCommandMessage({ id: 'evt-1:user', role: 'user', parts: [] })).toBe(false);
    });

    describe('resolveThinkingPlacementAfterClear', () => {
        const clear = createClearCommandMessage('command:clear:evt-1', 'complete');
        const user: ChatMessage = { id: 'evt-2:user', role: 'user', parts: [{ type: 'text', text: 'hi' }] };
        const streaming: ChatMessage = {
            id: 't4:assistant',
            role: 'assistant',
            metadata: { status: 'streaming' },
            parts: [{ type: 'text', text: 'Hel', state: 'streaming' }],
        };

        it('pins the indicator under the turn after /clear, not under /clear', () => {
            expect(resolveThinkingPlacementAfterClear('streaming', [clear, user])?.afterIndex).toBe(1);
            expect(resolveThinkingPlacementAfterClear('submitted', [clear, user, streaming])?.afterIndex).toBe(2);
        });

        it('hides the indicator once the reply is streaming visible text', () => {
            expect(resolveThinkingPlacementAfterClear('streaming', [clear, user, streaming])).toBeNull();
        });

        it('shows the indicator under /clear only while the first send has no row yet', () => {
            expect(resolveThinkingPlacementAfterClear('submitted', [clear])?.afterIndex).toBe(0);
            expect(resolveThinkingPlacementAfterClear('ready', [clear])).toBeNull();
        });

        it('pins the indicator under a trailing /compact until the next send has a row', () => {
            const compact = createCompactCommandMessage('command:compact:evt-9', 'complete');
            const settled: ChatMessage = {
                id: 't1:assistant',
                role: 'assistant',
                metadata: { status: 'complete' },
                parts: [{ type: 'text', text: 'Hello', state: 'done' }],
            };
            const followup: ChatMessage = { id: 'evt-3:user', role: 'user', parts: [{ type: 'text', text: 'next' }] };

            expect(resolveThinkingPlacementAfterClear('submitted', [user, settled, compact])?.afterIndex).toBe(2);
            expect(
                resolveThinkingPlacementAfterClear('submitted', [user, settled, compact, followup])?.afterIndex,
            ).toBe(3);
        });
    });
});
