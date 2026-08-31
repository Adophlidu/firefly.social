import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { formatTwitterProfileFromKoo } from '#/providers/koo/formatTwitterProfileFromKoo.js';
import type { KooUser } from '#/providers/types/Koo.js';

function legacyUser(overrides: Partial<KooUser> = {}): KooUser {
    return {
        rest_id: '44196397',
        is_blue_verified: true,
        legacy: {
            screen_name: 'elonmusk',
            name: 'Elon Musk',
            description: 'https://t.co/ZdBx5WABYx',
            profile_image_url_https: 'https://pbs.twimg.com/profile_images/example_normal.jpg',
            followers_count: 200000000,
            friends_count: 500,
            protected: false,
            verified: false,
            url: 'https://t.co/site',
            location: 'Austin, TX',
            following: true,
            followed_by: false,
            entities: {
                url: { urls: [{ url: 'https://t.co/site', expanded_url: 'https://tesla.com' }] },
                description: { urls: [{ url: 'https://t.co/ZdBx5WABYx', expanded_url: 'http://Terafab.AI' }] },
            },
        },
        ...overrides,
    };
}

describe('formatTwitterProfileFromKoo', () => {
    it('maps a legacy-shaped Koo user', () => {
        const profile = formatTwitterProfileFromKoo(legacyUser());

        expect(profile.source).toBe(Source.Twitter);
        expect(profile.profileId).toBe('44196397');
        expect(profile.handle).toBe('elonmusk');
        expect(profile.displayName).toBe('Elon Musk');
        expect(profile.bio).toBe('http://Terafab.AI');
        expect(profile.pfp).toBe('https://pbs.twimg.com/profile_images/example_400x400.jpg');
        expect(profile.followerCount).toBe(200000000);
        expect(profile.followingCount).toBe(500);
        expect(profile.verified).toBe(true);
        expect(profile.protected).toBe(false);
        expect(profile.website).toBe('https://tesla.com');
        expect(profile.location).toBe('Austin, TX');
        expect(profile.viewerContext).toEqual({
            following: true,
            followedBy: false,
            blocking: undefined,
            muting: undefined,
        });
    });

    it('maps the newer core/avatar user shape from GET /user', () => {
        const profile = formatTwitterProfileFromKoo({
            rest_id: '44196397',
            is_blue_verified: true,
            core: { name: 'Elon Musk', screen_name: 'elonmusk' },
            avatar: { image_url: 'https://pbs.twimg.com/profile_images/example_normal.jpg' },
            privacy: { protected: false },
            location: { location: '' },
            relationship_perspectives: { following: false, followed_by: true },
            legacy: {
                description: 'Mars & Cars',
                followers_count: 10,
                friends_count: 2,
                verified: false,
            },
        });

        expect(profile.handle).toBe('elonmusk');
        expect(profile.displayName).toBe('Elon Musk');
        expect(profile.verified).toBe(true);
        expect(profile.protected).toBe(false);
        expect(profile.viewerContext?.following).toBe(false);
        expect(profile.viewerContext?.followedBy).toBe(true);
    });

    it('defaults verified to false when blue-check fields are absent', () => {
        const user = legacyUser();
        delete user.is_blue_verified;
        delete user.legacy?.verified;

        expect(formatTwitterProfileFromKoo(user).verified).toBe(false);
    });
});
