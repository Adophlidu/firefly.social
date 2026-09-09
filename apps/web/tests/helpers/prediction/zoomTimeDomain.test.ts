import { expect, it } from 'vitest';

import { zoomTimeDomain } from '#/helpers/prediction/zoomTimeDomain.js';

it('keeps the date under the pointer fixed while zooming', () => {
    const next = zoomTimeDomain([100, 200], [100, 200], 0.25, -100);
    expect(next[0] + (next[1] - next[0]) * 0.25).toBeCloseTo(125);
    expect(next[1] - next[0]).toBeLessThan(100);
});

it('clamps both edges without extending the loaded history', () => {
    expect(zoomTimeDomain([100, 120], [100, 200], 1, 1000)).toEqual([100, 200]);
    expect(zoomTimeDomain([180, 200], [100, 200], 0, 1000)).toEqual([100, 200]);
});

it('keeps the viewport finite and nonzero after extreme wheel deltas', () => {
    const zoomed = zoomTimeDomain([100, 200], [100, 200], 0.5, -100000);
    expect(zoomed).toEqual([149.5, 150.5]);
    expect(zoomTimeDomain(zoomed, [100, 200], 0.5, 100000)).toEqual([100, 200]);
});

it('does not zoom a zero-width history or a zero wheel delta', () => {
    expect(zoomTimeDomain([100, 100], [100, 100], 0.5, -100)).toEqual([100, 100]);
    expect(zoomTimeDomain([120, 150], [100, 200], 0.5, 0)).toEqual([120, 150]);
});
