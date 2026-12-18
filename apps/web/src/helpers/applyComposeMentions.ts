import { CharTag, FireflyPlatform } from '@dimensiondev/enums';
import type { ComposeMention } from '@dimensiondev/iframe-bridge';
import type { Profile } from '@dimensiondev/types/firefly';

import { transformComposeTextToChars } from '#/helpers/transformComposeTextToChars.js';
import type { Chars, ComplexChars, MentionChars } from '#/types/chars.js';

const SOCIAL_PLATFORMS = new Set<string>([
    FireflyPlatform.Twitter,
    FireflyPlatform.Lens,
    FireflyPlatform.Farcaster,
    FireflyPlatform.Bsky,
]);

function toProfiles(mention: ComposeMention): Profile[] {
    return mention.profiles
        .filter((profile) => SOCIAL_PLATFORMS.has(profile.platform) && !!profile.handle)
        .map((profile) => ({
            platform_id: profile.platform_id,
            platform: profile.platform as FireflyPlatform,
            handle: profile.handle,
            name: profile.name || profile.handle,
            hit: profile.hit,
            score: profile.score,
        }));
}

function flattenChars(chars: Chars): Array<string | ComplexChars> {
    if (typeof chars === 'string') return chars ? [chars] : [];
    return chars;
}

/**
 * Turn iframe COMPOSE `mentions` into editor chars: each `content` (`@handle`) in `text`
 * becomes a mention node with the cross-at profiles. Unknown official handles in the
 * surrounding text still go through {@link transformComposeTextToChars}.
 */
export function applyComposeMentions(text: string, mentions: ComposeMention[] | undefined): Chars {
    if (!mentions?.length) return transformComposeTextToChars(text);

    const usable = mentions
        .map((mention) => ({ content: mention.content, profiles: toProfiles(mention) }))
        .filter((mention) => mention.content.startsWith('@') && mention.profiles.length > 0)
        // Longer handles first so `@alice` does not swallow `@alice.bsky.social`.
        .sort((a, b) => b.content.length - a.content.length);

    if (!usable.length) return transformComposeTextToChars(text);

    type Part = string | MentionChars;
    let parts: Part[] = [text];

    for (const mention of usable) {
        const next: Part[] = [];
        const mentionChars: MentionChars = {
            tag: CharTag.MENTION,
            visible: true,
            content: mention.content,
            profiles: mention.profiles,
        };

        for (const part of parts) {
            if (typeof part !== 'string') {
                next.push(part);
                continue;
            }
            let rest = part;
            let index = rest.indexOf(mention.content);
            while (index !== -1) {
                if (index > 0) next.push(rest.slice(0, index));
                next.push(mentionChars);
                rest = rest.slice(index + mention.content.length);
                index = rest.indexOf(mention.content);
            }
            if (rest) next.push(rest);
        }
        parts = next;
    }

    return parts.flatMap((part) =>
        typeof part === 'string' ? flattenChars(transformComposeTextToChars(part)) : [part],
    );
}
