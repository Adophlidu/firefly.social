import { describe, expect, test } from 'vitest';

import { formatPackBuybackRate } from '#/getPackBuybackRate.js';

const tier = (buybackPercentage: number) => ({ buybackPercentage, buybackExpiredInSeconds: 3600 });

describe('formatPackBuybackRate', () => {
    test('shows the best tier', () => {
        expect(formatPackBuybackRate({ buybackConfig: [tier(90), tier(85), tier(50)] })).toBe('90%');
        expect(formatPackBuybackRate({ buybackConfig: [tier(85), tier(93)] })).toBe('93%');
    });

    test('shows a placeholder without a config', () => {
        expect(formatPackBuybackRate({})).toBe('--');
        expect(formatPackBuybackRate({ buybackConfig: null })).toBe('--');
        expect(formatPackBuybackRate({ buybackConfig: [] })).toBe('--');
    });
});
