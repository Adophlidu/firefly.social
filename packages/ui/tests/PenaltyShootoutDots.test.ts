import { describe, expect, it } from 'vitest';

import { buildPenaltyDots, getPenaltyDotVariant } from '#/PenaltyShootoutDots.js';

describe('getPenaltyDotVariant', () => {
    it('maps each outcome to its dot variant', () => {
        expect(getPenaltyDotVariant(0)).toBe('pending');
        expect(getPenaltyDotVariant(1)).toBe('scored');
        expect(getPenaltyDotVariant(2)).toBe('missed');
    });
});

describe('buildPenaltyDots', () => {
    it('returns null when there are no kicks, so the UI renders nothing', () => {
        expect(buildPenaltyDots(undefined)).toBeNull();
        expect(buildPenaltyDots(null)).toBeNull();
        expect(buildPenaltyDots([])).toBeNull();
    });

    it('maps each kick to a descriptor with a stable index key', () => {
        expect(buildPenaltyDots([1, 2, 0])).toEqual([
            { key: 0, variant: 'scored' },
            { key: 1, variant: 'missed' },
            { key: 2, variant: 'pending' },
        ]);
    });

    it('grows beyond five kicks (no 5-cap)', () => {
        const seven = buildPenaltyDots([1, 1, 1, 1, 1, 1, 1]);
        expect(seven).toHaveLength(7);
        expect(seven?.[6]).toEqual({ key: 6, variant: 'scored' });
    });
});
