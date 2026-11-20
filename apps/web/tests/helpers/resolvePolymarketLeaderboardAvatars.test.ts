import { describe, expect, test } from 'vitest';

import { resolvePolymarketLeaderboardAvatars } from '#/helpers/resolvePolymarketLeaderboardAvatars.js';

const AVATAR = 'https://polymarket-upload.s3.us-east-2.amazonaws.com/profile-image-1.png';

describe('resolvePolymarketLeaderboardAvatars', () => {
    test('maps lowercased addresses to their uploaded image across pages', () => {
        const avatars = resolvePolymarketLeaderboardAvatars([
            { data: [{ user_id: '0xAbC', profile_image: AVATAR }] },
            { data: [{ user_id: '0xdef', profile_image: `${AVATAR}?2` }] },
        ]);
        expect(Object.fromEntries(avatars)).toEqual({ '0xabc': AVATAR, '0xdef': `${AVATAR}?2` });
    });

    test('accepts a page that is a bare list of rows', () => {
        const avatars = resolvePolymarketLeaderboardAvatars([[{ user_id: '0xabc', profile_image: AVATAR }]]);
        expect(avatars.get('0xabc')).toBe(AVATAR);
    });

    test('skips traders without an uploaded image', () => {
        const avatars = resolvePolymarketLeaderboardAvatars([
            {
                data: [
                    { user_id: '0x1', profile_image: '' },
                    { user_id: '0x2' },
                    { user_id: '0x3', profile_image: 'javascript:alert(1)' },
                    { profile_image: AVATAR },
                    null,
                ],
            },
        ]);
        expect(avatars.size).toBe(0);
    });

    test.each([undefined, null, 'nope', {}, [null], [{ data: 'nope' }]])('returns nothing for %j', (leaderboard) => {
        expect(resolvePolymarketLeaderboardAvatars(leaderboard).size).toBe(0);
    });
});
