import {
    FIREFLY_BSKY_PROFILE,
    FIREFLY_FARCASTER_PROFILE,
    FIREFLY_LENS_PROFILE,
    FIREFLY_TWITTER_PROFILE,
    ORB_FARCASTER_PROFILE,
    ORB_LENS_PROFILE,
    ORB_TWITTER_PROFILE,
} from '@dimensiondev/constants/mentions';
import { CharTag, FireflyPlatform } from '@dimensiondev/enums';

import type { Profile } from '#/providers/types/Firefly.js';
import type { MentionChars } from '#/types/chars.js';

export const FIREFLY_MENTION = {
    tag: CharTag.MENTION,
    visible: true,
    content: `@thefireflyapp`,
    profiles: [FIREFLY_TWITTER_PROFILE, FIREFLY_FARCASTER_PROFILE, FIREFLY_LENS_PROFILE, FIREFLY_BSKY_PROFILE],
} satisfies MentionChars;

export const ORB_MENTION = {
    tag: CharTag.MENTION,
    visible: true,
    content: `@orbclub`,
    profiles: [ORB_TWITTER_PROFILE, ORB_LENS_PROFILE, ORB_FARCASTER_PROFILE],
} satisfies MentionChars;

export const TRUMP_TWITTER_PROFILE: Profile = {
    platform_id: '25073877',
    platform: FireflyPlatform.Twitter,
    handle: 'realDonaldTrump',
    name: 'realDonaldTrump',
    hit: true,
    score: 0.07142878,
};
