import { createMention } from '@dimensiondev/campaign/bridge/shareMentions';
import {
    FIREFLY_BSKY_PROFILE,
    FIREFLY_FARCASTER_PROFILE,
    FIREFLY_LENS_PROFILE,
    FIREFLY_TWITTER_PROFILE,
    ORB_FARCASTER_PROFILE,
    ORB_LENS_PROFILE,
    ORB_TWITTER_PROFILE,
} from '@dimensiondev/constants/mentions';

/** Firefly and Orb on every platform they are on, so a cross post mentions the right account everywhere. */
export const SHARE_MENTIONS = [
    createMention('@thefireflyapp', [
        FIREFLY_TWITTER_PROFILE,
        FIREFLY_FARCASTER_PROFILE,
        FIREFLY_LENS_PROFILE,
        FIREFLY_BSKY_PROFILE,
    ]),
    createMention('@orbclub', [ORB_TWITTER_PROFILE, ORB_FARCASTER_PROFILE, ORB_LENS_PROFILE]),
];
