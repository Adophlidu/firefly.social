import { describe, expect, it } from 'vitest';

import { toPixelRuns } from '#/festive/festivePixels.js';

describe('toPixelRuns', () => {
    it('merges same-ink neighbours into one run and skips empty cells', () => {
        expect(toPixelRuns(['.RRr.', 'W W'])).toEqual([
            { x: 1, y: 0, width: 2, ink: 'R' },
            { x: 3, y: 0, width: 1, ink: 'r' },
            { x: 0, y: 1, width: 1, ink: 'W' },
            { x: 2, y: 1, width: 1, ink: 'W' },
        ]);
    });

    it('offsets every run by the sprite position', () => {
        expect(toPixelRuns(['G'], 4, 7)).toEqual([{ x: 4, y: 7, width: 1, ink: 'G' }]);
    });
});
