import { describe, expect, test } from 'vitest';

import { clampPan } from '#/helpers/cards/clampPan.js';

const STAGE = { width: 400, height: 300 };

describe('clampPan', () => {
    test('keeps a pan within the limits', () => {
        expect(clampPan({ translate: { x: 120, y: -80 }, scale: 2, stage: STAGE })).toEqual({ x: 120, y: -80 });
    });

    test('stops the image edges at the stage centre', () => {
        expect(clampPan({ translate: { x: 1000, y: -1000 }, scale: 2, stage: STAGE })).toEqual({ x: 400, y: -300 });
        expect(clampPan({ translate: { x: -1000, y: 1000 }, scale: 4, stage: STAGE })).toEqual({ x: -800, y: 600 });
    });

    test('an image at 1x is not pannable', () => {
        expect(clampPan({ translate: { x: 50, y: 50 }, scale: 1, stage: STAGE })).toEqual({ x: 0, y: 0 });
    });
});
