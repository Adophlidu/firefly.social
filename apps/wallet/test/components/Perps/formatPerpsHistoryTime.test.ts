import { describe, expect, it } from 'vitest';

import { formatRelativeTime, formatTradingDate } from '@/components/Perps/formatPerpsHistoryTime.js';

describe('Perps history time formatting', () => {
    it('formats dates with the selected locale', () => {
        const time = Date.UTC(2026, 7, 4, 6, 5, 4);

        expect(formatTradingDate(time, 'en-US')).not.toBe(formatTradingDate(time, 'zh-Hans'));
    });

    it('formats relative time with the selected locale', () => {
        const now = Date.UTC(2026, 7, 4, 6, 5, 4);

        expect(formatRelativeTime(now - 3 * 86_400_000, 'en-US', now)).toBe('3 days ago');
        expect(formatRelativeTime(now - 3 * 86_400_000, 'zh-Hans', now)).toBe('3天前');
    });
});
