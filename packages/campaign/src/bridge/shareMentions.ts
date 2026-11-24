import type { OfficialProfile } from '@dimensiondev/constants/mentions';
import type { Mention, MentionProfile } from '@dimensiondev/native-bridge';

/** The iOS host reads `account_id` as the user id; both hosts expect `namespace` to be the platform. */
function toNativeProfile(profile: OfficialProfile): MentionProfile {
    return { ...profile, account_id: profile.platform_id, namespace: profile.platform };
}

/** A native compose mention: `content` (e.g. `@Firefly`) bound to an official account on each platform. */
export function createMention(content: string, profiles: OfficialProfile[]): Mention {
    return { content, profiles: profiles.map(toNativeProfile) };
}

/**
 * Android's compose only binds a mention written as `@name`, two NBSP, U+2060 and the platform
 * count, two NBSP. Newer app builds rewrite a plain `@name` into it, older ones do not, so write it here.
 */
export function formatAndroidMentions(text: string, mentions: Mention[]): string {
    return mentions.reduce(
        (result, { content, profiles }) => result.replaceAll(content, `${content}  ⁠${profiles.length}  `),
        text,
    );
}
