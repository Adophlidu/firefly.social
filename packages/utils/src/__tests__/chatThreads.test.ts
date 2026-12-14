import { describe, expect, it, vi } from 'vitest';

import { getKnownThreadChain, hideContinuedThreads, resolveThreadChain } from '../chatThreads.js';

const a = { sessionId: 'a', continuedFrom: null };
const b = { sessionId: 'b', continuedFrom: 'a' };
const c = { sessionId: 'c', continuedFrom: 'b' };
const other = { sessionId: 'other' };

describe('hideContinuedThreads', () => {
    it('keeps the newest thread of each conversation, in order', () => {
        expect(hideContinuedThreads([other, c, a, b])).toEqual([other, c]);
    });

    it('keeps an old thread while the one that continues it is not listed', () => {
        expect(hideContinuedThreads([a, other])).toEqual([a, other]);
    });
});

describe('getKnownThreadChain', () => {
    it('follows the rows it has and ends at the first it lacks', () => {
        expect(getKnownThreadChain('c', [a, b, c])).toEqual(['c', 'b', 'a']);
        expect(getKnownThreadChain('c', [c])).toEqual(['c', 'b']);
        expect(getKnownThreadChain('x', [c])).toEqual(['x']);
    });

    it('stops on a loop', () => {
        expect(getKnownThreadChain('a', [{ sessionId: 'a', continuedFrom: 'b' }, b])).toEqual(['a', 'b']);
    });
});

describe('resolveThreadChain', () => {
    it('loads only the rows it lacks', async () => {
        const loadRow = vi.fn(async () => b);
        await expect(resolveThreadChain('c', [c, a], loadRow)).resolves.toEqual(['c', 'b', 'a']);
        expect(loadRow.mock.calls).toEqual([['b']]);
    });

    it('ends at a row that does not load', async () => {
        const loadRow = vi.fn(async () => {
            throw new Error('offline');
        });
        await expect(resolveThreadChain('c', [c], loadRow)).resolves.toEqual(['c', 'b']);
    });
});
