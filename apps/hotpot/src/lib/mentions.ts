import {
    FIREFLY_BSKY_PROFILE,
    FIREFLY_FARCASTER_PROFILE,
    FIREFLY_LENS_PROFILE,
    FIREFLY_TWITTER_PROFILE,
    type OfficialProfile,
    ORB_FARCASTER_PROFILE,
    ORB_LENS_PROFILE,
    ORB_TWITTER_PROFILE,
} from '@dimensiondev/constants/mentions';
import type { Mention, MentionProfile } from '@dimensiondev/native-bridge';

/** The iOS host reads `account_id` as the user id; both hosts expect `namespace` to be the platform. */
function toNativeProfile(profile: OfficialProfile): MentionProfile {
    return { ...profile, account_id: profile.platform_id, namespace: profile.platform };
}

/** Firefly and Orb on every platform they are on, so a cross post mentions the right account everywhere. */
export const SHARE_MENTIONS: Mention[] = [
    {
        content: '@thefireflyapp',
        profiles: [FIREFLY_TWITTER_PROFILE, FIREFLY_FARCASTER_PROFILE, FIREFLY_LENS_PROFILE, FIREFLY_BSKY_PROFILE].map(
            toNativeProfile,
        ),
    },
    {
        content: '@orbclub',
        profiles: [ORB_TWITTER_PROFILE, ORB_FARCASTER_PROFILE, ORB_LENS_PROFILE].map(toNativeProfile),
    },
];

/**
 * Android's compose only binds a mention written as `@name`, two NBSP, U+2060 and the platform
 * count, two NBSP. Newer app builds rewrite a plain `@name ` into it, older ones do not, so write it here.
 */
export function formatAndroidMentions(text: string, mentions: Mention[]): string {
    return mentions.reduce(
        (result, { content, profiles }) =>
            result.replaceAll(content, `${content}\u00A0\u00A0\u2060${profiles.length}\u00A0\u00A0`),
        text,
    );
}
