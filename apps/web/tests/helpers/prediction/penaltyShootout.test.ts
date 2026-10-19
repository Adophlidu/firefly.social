import { describe, expect, it } from 'vitest';

import { getPenaltyScore, sanitizePenaltyKicks } from '#/helpers/prediction/penaltyShootout.js';

describe('sanitizePenaltyKicks', () => {
    it('passes valid 0/1/2 kicks through untouched', () => {
        expect(sanitizePenaltyKicks([0, 1, 2, 1])).toEqual([0, 1, 2, 1]);
    });

    it('coerces out-of-range values to 0 (pending) so bad payloads never break rendering', () => {
        expect(sanitizePenaltyKicks([3, 9, -1])).toEqual([0, 0, 0]);
        expect(sanitizePenaltyKicks([1, 7, 2])).toEqual([1, 0, 2]);
    });

    it('returns an empty array for empty / undefined / null input', () => {
        expect(sanitizePenaltyKicks(undefined)).toEqual([]);
        expect(sanitizePenaltyKicks(null)).toEqual([]);
        expect(sanitizePenaltyKicks([])).toEqual([]);
    });
});

describe('getPenaltyScore', () => {
    it('counts only scored kicks (1), ignoring missed (2) and pending (0)', () => {
        // NLD vs MAR shootout: home scored 2 (kicks 1, 3), away scored 3 (kicks 2, 3, 5).
        expect(getPenaltyScore([1, 2, 1, 2, 2])).toBe(2);
        expect(getPenaltyScore([2, 1, 1, 2, 1])).toBe(3);
    });

    it('counts every kick as scored in a perfect 5-for-5', () => {
        expect(getPenaltyScore([1, 1, 1, 1, 1])).toBe(5);
    });

    it('returns 0 when no kicks were scored (all missed/pending)', () => {
        expect(getPenaltyScore([2, 2, 0])).toBe(0);
    });

    it('returns 0 for empty / undefined / null so the UI renders no superscript', () => {
        expect(getPenaltyScore(undefined)).toBe(0);
        expect(getPenaltyScore(null)).toBe(0);
        expect(getPenaltyScore([])).toBe(0);
    });
});
