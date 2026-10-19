import type { FireflyLinkClubSource, FireflyLinkSocialSource } from '#/fireflyLinkData.js';
import type { MarkdownSegment } from '#/fireflyUi.js';
import {
    type ChannelCardData,
    parseChannelCardPayload,
    parseSocialProfilePayload,
    type SocialProfileCardData,
} from '#/socialEntityCardData.js';

export interface SocialEntityHoverIndex {
    profile(source: FireflyLinkSocialSource, handle: string): SocialProfileCardData | undefined;
    channel(source: FireflyLinkClubSource, id: string): ChannelCardData | undefined;
}

const emptyProfile = () => undefined;
const emptyChannel = () => undefined;

export const EMPTY_SOCIAL_ENTITY_HOVER_INDEX: SocialEntityHoverIndex = {
    profile: emptyProfile,
    channel: emptyChannel,
};

/** `twitter` and `x` are one network; handles and channel ids compare case-insensitively. */
function entityKey(source: string, id: string): string {
    const normalized = source === 'twitter' || source === 'x' ? 'x' : source;
    return `${normalized}:${id.toLowerCase()}`;
}

/** Cards the agent emitted in this reply, keyed so a profile or club link can find its own. */
export function indexSocialEntityCards(segments: readonly MarkdownSegment[]): SocialEntityHoverIndex {
    const profiles = new Map<string, SocialProfileCardData>();
    const channels = new Map<string, ChannelCardData>();

    for (const segment of segments) {
        if (segment.type !== 'client-tool') continue;
        if (segment.name === '@firefly/social-profile') {
            const data = parseSocialProfilePayload(segment.payload);
            if (data) profiles.set(entityKey(data.source, data.handle), data);
        } else if (segment.name === '@firefly/social-channel') {
            const data = parseChannelCardPayload(segment.payload);
            if (data) channels.set(entityKey(data.source, data.id), data);
        }
    }

    return {
        profile(source, handle) {
            return profiles.get(entityKey(source, handle));
        },
        channel(source, id) {
            return channels.get(entityKey(source, id));
        },
    };
}

function fallbackName(name: string | undefined, fallback: string): string {
    const trimmed = name?.trim();
    return trimmed ? trimmed : fallback;
}

export function profileHoverCard(
    index: SocialEntityHoverIndex,
    source: FireflyLinkSocialSource,
    handle: string,
    fallback: { displayName?: string; avatar?: string },
): SocialProfileCardData {
    const known = index.profile(source, handle);
    if (known) return known;
    return {
        source: source === 'x' ? 'twitter' : source,
        handle,
        displayName: fallbackName(fallback.displayName, handle),
        avatar: fallback.avatar,
    };
}

export function channelHoverCard(
    index: SocialEntityHoverIndex,
    source: FireflyLinkClubSource,
    id: string,
    fallback: { name?: string; image?: string },
): ChannelCardData {
    const known = index.channel(source, id);
    if (known) return known;
    return {
        source,
        id,
        name: fallbackName(fallback.name, id),
        image: fallback.image,
    };
}
