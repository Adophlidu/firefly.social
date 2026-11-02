import { describe, expect, it, vi } from 'vitest';

vi.mock('@lingui/core/macro', () => ({
    t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values),
}));

import { memoryCategoryLabel, memoryTagLabel } from '#/helpers/memoryLabels.js';

describe('memoryCategoryLabel', () => {
    it('resolves each fixed category through Lingui literals', () => {
        expect(memoryCategoryLabel('profile')).toBe('Profile');
        expect(memoryCategoryLabel('trading')).toBe('Trading');
        expect(memoryCategoryLabel('other')).toBe('Other');
    });
});

describe('memoryTagLabel', () => {
    it('translates known agent tags', () => {
        expect(memoryTagLabel('travel')).toBe('Travel');
        expect(memoryTagLabel('chains')).toBe('Chains');
        expect(memoryTagLabel('risk_profile')).toBe('Risk Profile');
    });

    it('title-cases unknown tags without a catalog entry', () => {
        expect(memoryTagLabel('mileage_program')).toBe('Mileage Program');
        expect(memoryTagLabel('main-chain')).toBe('Main Chain');
    });
});
