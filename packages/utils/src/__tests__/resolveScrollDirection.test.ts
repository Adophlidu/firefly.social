import { describe, expect, test } from 'vitest';

import { resolveScrollDirection } from '../resolveScrollDirection';

describe('resolveScrollDirection', () => {
    test('returns down when scrolling past the threshold', () => {
        expect(resolveScrollDirection('up', 100, 120, 8)).toBe('down');
    });

    test('returns up when scrolling back past the threshold', () => {
        expect(resolveScrollDirection('down', 300, 280, 8)).toBe('up');
    });

    test('keeps the current direction for moves below the threshold', () => {
        expect(resolveScrollDirection('down', 300, 295, 8)).toBe('down');
        expect(resolveScrollDirection('up', 300, 305, 8)).toBe('up');
    });

    test('is always up at the top, including overscroll', () => {
        expect(resolveScrollDirection('down', 40, 0, 8)).toBe('up');
        expect(resolveScrollDirection('down', 0, -30, 8)).toBe('up');
    });
});
