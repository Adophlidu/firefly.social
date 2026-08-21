import type { EveMessage } from 'eve/client';
import { describe, expect, it } from 'vitest';

import {
    getQuickNavTickCount,
    getUserTurns,
    resolveActiveTurnIndex,
    resolveQuickNavTickIndex,
    shouldShowQuickNav,
    userMessageElementId,
} from '#/lib/userTurns.js';

function message(id: string, role: EveMessage['role'], text: string): EveMessage {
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

describe('getQuickNavTickCount', () => {
    it('draws one tick per question until the cap', () => {
        expect(getQuickNavTickCount(5)).toBe(5);
        expect(getQuickNavTickCount(10)).toBe(10);
    });

    it('stays at ten ticks once the thread is longer than the cap', () => {
        expect(getQuickNavTickCount(11)).toBe(10);
        expect(getQuickNavTickCount(50)).toBe(10);
    });
});

describe('resolveQuickNavTickIndex', () => {
    it('highlights the matching tick while count is at or below the cap', () => {
        expect(resolveQuickNavTickIndex(0, 8)).toBe(0);
        expect(resolveQuickNavTickIndex(3, 8)).toBe(3);
        expect(resolveQuickNavTickIndex(9, 10)).toBe(9);
    });

    it('maps the first and last questions onto the ends of a ten-tick rail', () => {
        expect(resolveQuickNavTickIndex(0, 25)).toBe(0);
        expect(resolveQuickNavTickIndex(24, 25)).toBe(9);
    });

    it('maps a midpoint question onto the middle of the rail', () => {
        expect(resolveQuickNavTickIndex(12, 25)).toBe(5);
    });
});

describe('userMessageElementId', () => {
    it('prefixes the message id', () => {
        expect(userMessageElementId('abc')).toBe('user-message-abc');
    });
});
