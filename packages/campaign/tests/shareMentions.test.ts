import type { OfficialProfile } from '@dimensiondev/constants/mentions';
import { describe, expect, it } from 'vitest';

import { createMention, formatAndroidMentions } from '#/bridge/shareMentions.js';

const profile = { platform: 'farcaster', platform_id: '123', handle: 'firefly' } as unknown as OfficialProfile;

describe('shareMentions', () => {
    it('maps official profiles to the shape both native hosts read', () => {
        expect(createMention('@Firefly', [profile])).toEqual({
            content: '@Firefly',
            profiles: [{ ...profile, account_id: '123', namespace: 'farcaster' }],
        });
    });

    it('writes the Android mention marker after every occurrence', () => {
        const mention = createMention('@Firefly', [profile, profile]);
        expect(formatAndroidMentions('Hi @Firefly and @Firefly', [mention])).toBe(
            'Hi @Firefly  ⁠2   and @Firefly  ⁠2  ',
        );
    });
});
