import { describe, expect, it } from 'vitest';

import { areTodosFinished, parseTodoResult } from '#/parseTodoResult.js';

describe('parseTodoResult', () => {
    it('returns null when there are no items', () => {
        expect(parseTodoResult(undefined, undefined)).toBeNull();
        expect(parseTodoResult({ todos: [] }, { counts: { total: 0 }, todos: [] })).toBeNull();
    });

    it('reads eve TODO_OUTPUT_SCHEMA items', () => {
        expect(
            parseTodoResult(
                { todos: [] },
                {
                    counts: { cancelled: 0, completed: 1, in_progress: 1, pending: 1, total: 3 },
                    todos: [
                        { content: 'Search', priority: 'high', status: 'completed' },
                        { content: 'Write', priority: 'medium', status: 'in_progress' },
                        { content: 'Ship', priority: 'low', status: 'pending' },
                    ],
                },
            ),
        ).toEqual([
            { content: 'Search', status: 'completed' },
            { content: 'Write', status: 'in_progress' },
            { content: 'Ship', status: 'pending' },
        ]);
    });

    it('falls back to the in-flight input list', () => {
        expect(parseTodoResult({ todos: [{ content: 'Draft', status: 'pending' }] }, undefined)).toEqual([
            { content: 'Draft', status: 'pending' },
        ]);
    });

    it('treats cancelled and unknown statuses distinctly', () => {
        expect(
            parseTodoResult(undefined, {
                todos: [
                    { content: 'Skip', status: 'cancelled' },
                    { content: 'Odd', status: 'blocked' },
                ],
            }),
        ).toEqual([
            { content: 'Skip', status: 'cancelled' },
            { content: 'Odd', status: 'pending' },
        ]);
    });
});

describe('areTodosFinished', () => {
    it('is false for an empty list', () => {
        expect(areTodosFinished([])).toBe(false);
    });

    it('is false while any item is still open', () => {
        expect(
            areTodosFinished([
                { content: 'Search', status: 'completed' },
                { content: 'Write', status: 'in_progress' },
            ]),
        ).toBe(false);
        expect(
            areTodosFinished([
                { content: 'Search', status: 'completed' },
                { content: 'Write', status: 'pending' },
            ]),
        ).toBe(false);
    });

    it('is true when every item is completed or cancelled', () => {
        expect(
            areTodosFinished([
                { content: 'Search', status: 'completed' },
                { content: 'Skip', status: 'cancelled' },
            ]),
        ).toBe(true);
    });
});
