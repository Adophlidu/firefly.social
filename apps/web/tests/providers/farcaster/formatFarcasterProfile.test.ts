import { describe, expect, test } from 'vitest';

import { formatFarcasterProfileFromFirefly } from '#/providers/farcaster/formatFarcasterProfileFromFirefly.js';
import { formatFarcasterProfileFromSuggestedFollow } from '#/providers/farcaster/formatFarcasterProfileFromSuggestedFollow.js';
import type { FarcasterSuggestedFollowUser, User } from '#/providers/types/Firefly.js';

const user: User = {
    pfp: '',
    username: 'alice',
    display_name: null,
    following: 0,
    followers: 0,
    addresses: [],
    solanaAddresses: [],
    fid: '1234',
};

const suggestedUser: FarcasterSuggestedFollowUser = {
    pfp: '',
    display_name: null,
    bio: '',
    username: 'alice',
    following: 0,
    followers: 0,
    addresses: [],
    fid: 1234,
    isFollowing: false,
    isFollowedBack: false,
    solanaAddresses: [],
};

describe('Farcaster profile formatters with a null display name', () => {
    test('formatFarcasterProfileFromFirefly', () => {
        const profile = formatFarcasterProfileFromFirefly(user);
        expect(profile.displayName).toBe('');
        expect(profile.fullHandle).toBe('alice');
    });

    test('formatFarcasterProfileFromSuggestedFollow', () => {
        expect(formatFarcasterProfileFromSuggestedFollow(suggestedUser).displayName).toBe('');
    });
});
