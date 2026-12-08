import { describe, expect, it } from 'vitest';

import { isSwayAtRest, stepSway, SWAY_MAX_ANGLE, SWAY_REACH, swayPush } from '#/festive/garlandSway.js';

describe('garland sway', () => {
    it('pushes hardest at the bulb and not at all beyond the reach', () => {
        expect(swayPush(0, 10)).toBeGreaterThan(swayPush(SWAY_REACH / 2, 10));
        expect(swayPush(SWAY_REACH / 2, 10)).toBeGreaterThan(0);
        expect(swayPush(SWAY_REACH, 10)).toBe(0);
        expect(swayPush(-SWAY_REACH * 2, 10)).toBe(0);
    });

    it('pushes in the direction the pointer travels', () => {
        expect(swayPush(5, 10)).toBeGreaterThan(0);
        expect(swayPush(5, -10)).toBeLessThan(0);
    });

    it('swings past the resting point and comes back to rest', () => {
        const bulb = { angle: 0, velocity: 180 };
        let crossed = false;
        let seconds = 0;
        while (!isSwayAtRest(bulb) && seconds < 20) {
            stepSway(bulb, 1 / 60);
            seconds += 1 / 60;
            if (bulb.angle < -1) crossed = true;
        }
        expect(crossed).toBe(true);
        expect(seconds).toBeGreaterThan(1);
        expect(seconds).toBeLessThan(8);
    });

    it('never swings past the limit', () => {
        const bulb = { angle: 0, velocity: 5000 };
        for (let i = 0; i < 240; i += 1) {
            stepSway(bulb, 1 / 60);
            expect(Math.abs(bulb.angle)).toBeLessThanOrEqual(SWAY_MAX_ANGLE);
        }
    });
});
