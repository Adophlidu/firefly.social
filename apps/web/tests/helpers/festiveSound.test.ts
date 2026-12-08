import { describe, expect, it } from 'vitest';

import { createRateLimiter, festiveScore, festiveScoreDuration } from '#/helpers/festiveSound.js';

describe('createRateLimiter', () => {
    it('lets one call through per interval', () => {
        const allow = createRateLimiter(120);
        expect(allow(1000)).toBe(true);
        expect(allow(1050)).toBe(false);
        expect(allow(1119)).toBe(false);
        expect(allow(1120)).toBe(true);
    });
});

describe('festiveScore', () => {
    it('keeps every partial quiet and short', () => {
        for (const name of ['like', 'publish', 'blizzard'] as const) {
            const score = festiveScore(name, () => 0.5);
            expect(score.tones.length + score.noises.length).toBeGreaterThan(0);
            for (const tone of score.tones) {
                expect(tone.peak).toBeLessThanOrEqual(0.6);
                expect(tone.attack).toBeLessThan(0.01);
            }
            expect(festiveScoreDuration(score)).toBeLessThanOrEqual(2.5);
        }
    });

    it('plays the like chime as a single ~400 ms strike', () => {
        const score = festiveScore('like', () => 0.5);
        expect(score.tones.every((tone) => tone.offset === 0)).toBe(true);
        expect(festiveScoreDuration(score)).toBeCloseTo(0.404, 2);
    });

    it('rises through the publish arpeggio', () => {
        const fundamentals = festiveScore('publish')
            .tones.filter((_, index) => index % 3 === 0)
            .map((tone) => tone.frequency);
        expect([...fundamentals].sort((a, b) => a - b)).toEqual(fundamentals);
    });
});
