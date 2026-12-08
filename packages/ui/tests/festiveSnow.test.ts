import { describe, expect, it } from 'vitest';

import { readBlizzardDuration } from '#/festive/festiveEvents.js';
import { computeSnowBudget, isLowPowerDevice, SNOW_PARTICLE_CAP, totalParticles } from '#/festive/snow/budget.js';
import {
    approach,
    blizzardEnvelope,
    clampFrameDelta,
    createRandom,
    parseRgbChannels,
    readingColumnFactor,
    valueNoise,
} from '#/festive/snow/math.js';

const desktop = { width: 2560, height: 1440, theme: 'dark', intensity: 'full', lowPower: false } as const;

describe('computeSnowBudget', () => {
    it('stays inside the particle cap on a large desktop', () => {
        const budget = computeSnowBudget(desktop);
        expect(totalParticles(budget)).toBeLessThanOrEqual(SNOW_PARTICLE_CAP);
        expect(budget).toEqual({ far: 120, mid: 70, near: 22, motes: 8 });
    });

    it('scales with the viewport area and keeps a floor on phones', () => {
        expect(computeSnowBudget({ ...desktop, width: 1440, height: 900 })).toEqual({
            far: 78,
            mid: 36,
            near: 9,
            motes: 7,
        });
        expect(computeSnowBudget({ ...desktop, width: 360, height: 780 })).toEqual({
            far: 26,
            mid: 13,
            near: 3,
            motes: 4,
        });
    });

    it('thins out for light theme and low-power devices', () => {
        const dark = totalParticles(computeSnowBudget(desktop));
        const light = totalParticles(computeSnowBudget({ ...desktop, theme: 'light' }));
        const low = totalParticles(computeSnowBudget({ ...desktop, lowPower: true }));
        expect(light).toBeLessThan(dark);
        expect(low).toBeLessThan(dark * 0.6);
    });

    it('drops the in-front layer and the motes on calm routes', () => {
        const calm = computeSnowBudget({ ...desktop, intensity: 'calm' });
        expect(calm.near).toBe(0);
        expect(calm.motes).toBe(0);
        expect(calm.far).toBeLessThan(120);
    });

    it('returns nothing for an empty viewport', () => {
        expect(totalParticles(computeSnowBudget({ ...desktop, width: 0 }))).toBe(0);
    });
});

describe('isLowPowerDevice', () => {
    it('reads cores, memory and Save-Data', () => {
        expect(isLowPowerDevice({ hardwareConcurrency: 4 })).toBe(true);
        expect(isLowPowerDevice({ hardwareConcurrency: 8, deviceMemory: 4 })).toBe(true);
        expect(isLowPowerDevice({ hardwareConcurrency: 8, connection: { saveData: true } })).toBe(true);
        expect(isLowPowerDevice({ hardwareConcurrency: 8, deviceMemory: 8 })).toBe(false);
        expect(isLowPowerDevice({})).toBe(false);
        expect(isLowPowerDevice(undefined)).toBe(false);
    });
});

describe('snow math', () => {
    it('clamps frame deltas so a resumed tab does not teleport flakes', () => {
        expect(clampFrameDelta(16)).toBeCloseTo(0.016);
        expect(clampFrameDelta(5000)).toBeCloseTo(1 / 30);
        expect(clampFrameDelta(-1)).toBe(0);
        expect(clampFrameDelta(Number.NaN)).toBe(0);
    });

    it('eases toward a target independent of frame rate', () => {
        const once = approach(10, 0, 0.2, 0.5);
        let twice = approach(10, 0, 0.1, 0.5);
        twice = approach(twice, 0, 0.1, 0.5);
        expect(once).toBeCloseTo(twice);
        expect(approach(10, 0, 1, 0)).toBe(0);
    });

    it('keeps value noise in range and continuous', () => {
        for (let x = 0; x < 20; x += 0.37) {
            const value = valueNoise(x);
            expect(value).toBeGreaterThanOrEqual(-1);
            expect(value).toBeLessThanOrEqual(1);
            expect(Math.abs(valueNoise(x + 0.001) - value)).toBeLessThan(0.01);
        }
    });

    it('produces a repeatable random sequence', () => {
        const a = createRandom(42);
        const b = createRandom(42);
        expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    });

    it('dims flakes over the reading column with a soft edge', () => {
        const span = { left: 100, right: 500 };
        expect(readingColumnFactor(50, span, 0.5)).toBe(1);
        expect(readingColumnFactor(300, span, 0.5)).toBe(0.5);
        const edge = readingColumnFactor(132, span, 0.5);
        expect(edge).toBeGreaterThan(0.5);
        expect(edge).toBeLessThan(1);
        expect(readingColumnFactor(300, null, 0.5)).toBe(1);
    });

    it('ramps a blizzard up, holds it and settles', () => {
        expect(blizzardEnvelope(0, 2)).toBe(0);
        expect(blizzardEnvelope(0.45, 2)).toBeGreaterThan(0);
        expect(blizzardEnvelope(2, 2)).toBe(1);
        expect(blizzardEnvelope(4, 2)).toBeLessThan(1);
        expect(blizzardEnvelope(10, 2)).toBe(0);
    });

    it('parses token channel triples', () => {
        expect(parseRgbChannels(' 236 244 255 ')).toEqual([236, 244, 255]);
        expect(parseRgbChannels('1, 2, 3')).toEqual([1, 2, 3]);
        expect(parseRgbChannels('')).toBeNull();
        expect(parseRgbChannels('red')).toBeNull();
    });
});

describe('readBlizzardDuration', () => {
    it('defaults and clamps the requested hold', () => {
        expect(readBlizzardDuration(null)).toBe(3500);
        expect(readBlizzardDuration({ durationMs: 100 })).toBe(500);
        expect(readBlizzardDuration({ durationMs: 60_000 })).toBe(12_000);
        expect(readBlizzardDuration({ durationMs: 4000 })).toBe(4000);
    });
});
