import { describe, expect, it } from 'vitest';

import { readWrappedReviewUid, wrapped2026OgCard, wrapped2026OgImagePath } from '#/helpers/wrapped2026Og.js';

describe('wrapped2026Og', () => {
    it('reads a numeric uid and falls back to sid', () => {
        expect(readWrappedReviewUid('1703719365', undefined)).toBe('1703719365');
        expect(readWrappedReviewUid(undefined, '1703719365')).toBe('1703719365');
        expect(readWrappedReviewUid('abc', '42')).toBe('42');
        expect(readWrappedReviewUid('abc', undefined)).toBeNull();
    });

    it('builds the server image path for that uid', () => {
        expect(wrapped2026OgImagePath('1703719365')).toBe('/api/og/wrapped-2026/image?uid=1703719365');
    });

    it('maps a saved review onto the OG card stats', () => {
        expect(
            wrapped2026OgCard('ddjking001', {
                social: { total_posts: 10 },
                top_liked_post: { skip: false, like_count: 0 },
                categories: { top: [] },
                win_rate: { peak_winrate_month: null, peak_winrate_value: null },
            }),
        ).toEqual({
            username: 'ddjking001',
            posts: '10',
            likes: '0',
            market: '-',
            marketIsText: false,
            win: '-',
        });
    });
});
