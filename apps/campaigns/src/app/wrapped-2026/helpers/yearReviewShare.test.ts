import { describe, expect, test } from 'vitest';

import { parseDisplayUid, yearReviewShareUrl } from '#/app/wrapped-2026/helpers/yearReviewShare.js';

describe('yearReviewShare', () => {
    test('keeps a numeric display UID and drops anything else', () => {
        expect(parseDisplayUid('1703719365')).toBe('1703719365');
        expect(parseDisplayUid(' 1703719365 ')).toBe('1703719365');
        expect(parseDisplayUid('fid-3')).toBeNull();
        expect(parseDisplayUid('')).toBeNull();
    });

    test('puts the account id on the campaign URL as sid', () => {
        expect(yearReviewShareUrl('1703719365')).toBe(
            'https://firefly.social/campaigns-iframe/wrapped-2026?sid=1703719365',
        );
        expect(yearReviewShareUrl(null)).toBe('https://firefly.social/campaigns-iframe/wrapped-2026');
    });
});
