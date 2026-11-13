import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { composeUserMessageText } from '@dimensiondev/ui/userClientTools';
import { describe, expect, it } from 'vitest';

import { getUserTurns, resolveActiveTurnIndex, shouldShowQuickNav, userMessageElementId } from '#/lib/userTurns.js';

function message(id: string, role: ChatMessage['role'], text: string): ChatMessage {
    return {
        id,
        role,
        parts: [{ type: 'text', text }],
    };
}

describe('getUserTurns', () => {
    it('keeps user questions in order and skips assistant rows', () => {
        const turns = getUserTurns([
            message('q1', 'user', 'How do I file taxes?'),
            message('a1', 'assistant', 'File once a year.'),
            message('q2', 'user', 'When does it start?'),
            message('a2', 'assistant', 'In June.'),
        ]);
        expect(turns).toEqual([
            { id: 'q1', text: 'How do I file taxes?' },
            { id: 'q2', text: 'When does it start?' },
        ]);
    });

    it('collapses whitespace for the nav label and drops empty user messages', () => {
        const turns = getUserTurns([message('blank', 'user', '   \n  '), message('q1', 'user', '  Hello\n\nworld  ')]);
        expect(turns).toEqual([{ id: 'q1', text: 'Hello world' }]);
    });

    it('labels a quoted question by its text, not the quote', () => {
        const turns = getUserTurns([message('q1', 'user', composeUserMessageText(null, 'Why?', 'Gas fees\nspiked'))]);
        expect(turns).toEqual([{ id: 'q1', text: 'Why?' }]);
    });

    it('labels a turn by its text, or by its attached card when there is no text', () => {
        const card = {
            name: '@firefly/social-channel',
            payload: { source: 'farcaster', id: 'base', name: 'Base' },
        };
        const turns = getUserTurns([
            message('q1', 'user', composeUserMessageText(card, 'What is this channel about?')),
            message('q2', 'user', composeUserMessageText(card, '')),
        ]);
        expect(turns).toEqual([
            { id: 'q1', text: 'What is this channel about?' },
            { id: 'q2', text: 'Base' },
        ]);
    });

    it('keeps image-only user turns using the filename', () => {
        const turns = getUserTurns([
            {
                id: 'img-1',
                role: 'user',
                parts: [{ type: 'file', mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png' }],
            },
        ]);
        expect(turns).toEqual([{ id: 'img-1', text: 'shot.png' }]);
    });
});

describe('resolveActiveTurnIndex', () => {
    it('stays on the first question when nothing has reached the marker', () => {
        expect(resolveActiveTurnIndex([120, 240], 80)).toBe(0);
    });

    it('keeps a turn active through its answer until the next question crosses the marker', () => {
        expect(resolveActiveTurnIndex([10, 200, 400], 80)).toBe(0);
        expect(resolveActiveTurnIndex([10, 200, 400], 200)).toBe(1);
        expect(resolveActiveTurnIndex([10, 200, 400], 450)).toBe(2);
    });

    it('forces the last turn once the thread is scrolled to the bottom', () => {
        // Short final answer: the last question sits below the marker, but there
        // is nothing left to scroll, so it must still win.
        expect(resolveActiveTurnIndex([10, 200, 400], 80, true)).toBe(2);
        expect(resolveActiveTurnIndex([10, 200, 400], 80, false)).toBe(0);
        expect(resolveActiveTurnIndex([], 80, true)).toBe(0);
    });
});

describe('shouldShowQuickNav', () => {
    it('hides the nav until there are at least five user questions', () => {
        expect(shouldShowQuickNav(4, 2000, 800)).toBe(false);
        expect(shouldShowQuickNav(5, 2000, 800)).toBe(true);
    });

    it('hides the nav when the thread still fits in the viewport', () => {
        expect(shouldShowQuickNav(8, 600, 800)).toBe(false);
        expect(shouldShowQuickNav(8, 800, 800)).toBe(false);
        expect(shouldShowQuickNav(8, 801, 800)).toBe(true);
    });
});

describe('userMessageElementId', () => {
    it('prefixes the message id', () => {
        expect(userMessageElementId('abc')).toBe('user-message-abc');
    });
});
