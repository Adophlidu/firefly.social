import { describe, expect, it } from 'vitest';

import { formatTradingDate } from '#/components/Perps/formatPerpsHistoryTime.js';

describe('Perps history time formatting', () => {
    it('formats dates with the selected locale', () => {
        const time = Date.UTC(2026, 7, 4, 6, 5, 4);

        expect(formatTradingDate(time, 'en-US')).not.toBe(formatTradingDate(time, 'zh-Hans'));
    });
});
