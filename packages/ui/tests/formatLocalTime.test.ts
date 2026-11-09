import { describe, expect, it } from 'vitest';

import { formatLocalTime } from '#/formatLocalTime.js';

describe('formatLocalTime', () => {
    // Noon UTC stays on Nov 15 or 16 in every timezone, so the date part is stable.
    const instant = new Date('2026-11-15T12:00:00Z');

    it('formats the date in the given locale', () => {
        expect(formatLocalTime(instant, 'en')).toMatch(/^Nov 1[56], 2026/);
        expect(formatLocalTime(instant, 'zh-Hant')).toMatch(/^2026年11月1[56]日/);
    });
});
