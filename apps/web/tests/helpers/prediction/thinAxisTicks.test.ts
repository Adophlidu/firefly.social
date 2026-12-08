import { describe, expect, test } from 'vitest';

import { thinAxisTicks } from '#/helpers/prediction/thinAxisTicks.js';

const identity = (x: number) => x;

describe('thinAxisTicks', () => {
    test('keeps ticks that are far enough apart', () => {
        expect(thinAxisTicks([0, 100, 200], identity, String, 72)).toEqual([0, 100, 200]);
    });

    test('drops ticks closer than the minimum gap to the last kept one', () => {
        // Per-minute ticks 40px apart: every other one survives.
        const ticks = [0, 40, 80, 120, 160, 200, 240];
        expect(thinAxisTicks(ticks, identity, String, 72)).toEqual([0, 80, 160, 240]);
    });

    test('drops ticks that repeat the previous label', () => {
        const ticks = [0, 100, 200, 300];
        const label = (x: number) => (x < 250 ? 'Nov 25' : 'Nov 26');
        expect(thinAxisTicks(ticks, identity, label, 72)).toEqual([0, 300]);
    });

    test('returns an empty list for no ticks', () => {
        expect(thinAxisTicks([], identity, String, 72)).toEqual([]);
    });
});
