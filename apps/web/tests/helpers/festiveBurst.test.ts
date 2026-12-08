import { describe, expect, it } from 'vitest';

import {
    BURST_DURATION_MS,
    createBurstParticles,
    particleAt,
    rgbChannelsToHex,
    snowCrystalPath,
    starPath,
} from '#/helpers/festiveBurst.js';

function sequence(values: number[]) {
    let index = 0;
    return () => values[index++ % values.length];
}

describe('createBurstParticles', () => {
    it('makes 6 to 10 particles mixing crystals and embers', () => {
        for (const first of [0, 0.5, 0.999]) {
            const particles = createBurstParticles(sequence([first, 0.3, 0.7]));
            expect(particles.length).toBeGreaterThanOrEqual(6);
            expect(particles.length).toBeLessThanOrEqual(10);
            expect(particles.some((particle) => particle.kind === 'crystal')).toBe(true);
            expect(particles.some((particle) => particle.kind === 'ember')).toBe(true);
        }
    });
});

describe('particleAt', () => {
    const [particle] = createBurstParticles(sequence([0, 0, 0.5]));

    it('starts at the origin, invisible-sized, fully opaque', () => {
        const frame = particleAt(particle, 0);
        expect(frame.x).toBeCloseTo(0);
        expect(frame.y).toBeCloseTo(0);
        expect(frame.scale).toBe(0);
        expect(frame.alpha).toBe(1);
    });

    it('travels a short distance and has faded out by the end', () => {
        const end = particleAt(particle, BURST_DURATION_MS);
        expect(Math.hypot(end.x, end.y)).toBeGreaterThan(20);
        expect(Math.hypot(end.x, end.y)).toBeLessThan(80);
        expect(end.alpha).toBe(0);
    });
});

describe('shape paths', () => {
    it('draws closed paths for canvas-confetti', () => {
        expect(snowCrystalPath(10)).toMatch(/^M.*Z$/);
        expect(snowCrystalPath(10).match(/M/g)).toHaveLength(18);
        expect(starPath(10).match(/L/g)).toHaveLength(9);
        expect(starPath(10)).not.toContain('NaN');
    });
});

describe('rgbChannelsToHex', () => {
    it('converts the token format to hex', () => {
        expect(rgbChannelsToHex('255 209 128')).toBe('#ffd180');
        expect(rgbChannelsToHex(' 6 16 30 ')).toBe('#06101e');
    });

    it.each(['', '255 209', '256 0 0', 'a b c', '1.5 2 3'])('rejects %j', (value) => {
        expect(rgbChannelsToHex(value)).toBeNull();
    });
});
