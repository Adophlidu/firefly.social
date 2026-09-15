import type {
    AppBskyActorDefs,
    AppBskyFeedDefs,
    AppBskyFeedPost,
    AppBskyRichtextFacet,
    ComAtprotoLabelDefs,
    ModerationPrefs,
} from '@atproto/api';

import { isBsky } from '#/providers/bsky/bskyTypes.js';

type Actor = AppBskyActorDefs.ProfileViewBasic;
type RecordPost = AppBskyFeedPost.Record;
type Label = ComAtprotoLabelDefs.Label;
const defaults: Record<string, string> = {
    '!hide': 'hide',
    '!warn': 'warn',
    '!no-unauthenticated': 'hide',
    porn: 'hide',
    sexual: 'warn',
    nudity: 'ignore',
    'graphic-media': 'warn',
    gore: 'warn',
};

function hasLabel(labels: Label[] | undefined, did: string, prefs: ModerationPrefs, userDid?: string) {
    return (
        labels?.some((label) => {
            if (!Object.hasOwn(defaults, label.val)) return false;
            const self = label.src === did;
            const labeler = prefs.labelers.find((x) => x.did === label.src);
            if (!self && !labeler) return false;
            if (self && (label.val === '!hide' || label.val === '!warn')) return false;
            if (label.val === '!no-unauthenticated' && userDid) return false;
            if (label.val.startsWith('!')) return true;
            if (['porn', 'sexual', 'graphic-media', 'gore'].includes(label.val) && !prefs.adultContentEnabled)
                return true;
            return (
                ((!self && labeler?.labels[label.val]) || prefs.labels[label.val] || defaults[label.val]) !== 'ignore'
            );
        }) ?? false
    );
}

function hasActorCause(actor: Actor, prefs: ModerationPrefs, userDid?: string) {
    return !!(
        actor.viewer?.muted ||
        actor.viewer?.blocking ||
        actor.viewer?.blockedBy ||
        hasLabel(actor.labels, actor.did, prefs, userDid)
    );
}

// Word-boundary and punctuation matching follow @atproto/api's moderation rules:
// https://github.com/bluesky-social/atproto/blob/main/packages/api/src/moderation/mutewords.ts
export function matchesBskyMutedWords(
    text: string,
    prefs: ModerationPrefs,
    actor: Actor,
    langs?: string[],
    facets?: AppBskyRichtextFacet.Main[],
    outlineTags?: string[],
): boolean {
    const tags = [
        ...(outlineTags ?? []),
        ...(facets ?? []).flatMap((f) => f.features.filter(isBsky.richtextFacetTag).map((x) => x.tag)),
    ].map((x) => x.toLowerCase());
    const lower = text.toLowerCase();
    return (
        prefs.mutedWords?.some((word) => {
            if (word.expiresAt && word.expiresAt < new Date().toISOString()) return false;
            if (word.actorTarget === 'exclude-following' && actor.viewer?.following) return false;
            const value = word.value.toLowerCase();
            if (tags.includes(value)) return true;
            if (!word.targets.includes('content')) return false;
            if (
                (value.length === 1 || ['ja', 'zh', 'ko', 'th', 'vi'].includes(langs?.[0] ?? '')) &&
                lower.includes(value)
            )
                return true;
            if (value.length > lower.length) return false;
            if (value === lower || (/[\s\p{P}]/u.test(value) && lower.includes(value))) return true;

            for (const part of lower.split(/[\s\n\t\r\f\v]+?/g)) {
                if (part === value) return true;
                const trimmed = part.replace(/(?:^\p{P}+|\p{P}+$)/gu, '');
                if (trimmed === value) return true;
                if (value.length > trimmed.length || !/\p{P}/u.test(trimmed)) continue;
                // Match the existing moderation rule: slash-separated terms do not match a joined word.
                if (trimmed.includes('/')) return false;
                const spaced = trimmed.replace(/\p{P}+/gu, ' ');
                if (
                    spaced === value ||
                    spaced.replace(/\s/gu, '') === value ||
                    trimmed.split(/\p{P}+/u).includes(value)
                )
                    return true;
            }

            return false;
        }) ?? false
    );
}

function recordMuted(record: RecordPost, actor: Actor, prefs: ModerationPrefs) {
    return matchesBskyMutedWords(record.text, prefs, actor, record.langs, record.facets, record.tags);
}
function imagesMuted(embed: unknown, actor: Actor, prefs: ModerationPrefs, langs?: string[]) {
    return (
        (isBsky.embedImages(embed) || isBsky.embedImagesView(embed)) &&
        embed.images.some((image) => matchesBskyMutedWords(image.alt, prefs, actor, langs))
    );
}
function externalMuted(embed: unknown, actor: Actor, prefs: ModerationPrefs) {
    return (
        (isBsky.embedExternal(embed) || isBsky.embedExternalView(embed)) &&
        matchesBskyMutedWords(`${embed.external.title} ${embed.external.description}`, prefs, actor)
    );
}
function quoted(embed: unknown) {
    if (isBsky.embedRecordView(embed)) return embed.record;
    if (isBsky.embedRecordWithMediaView(embed)) return embed.record.record;
    return undefined;
}

/** Firefly splits replies by the presence of a moderation cause, not the SDK's UI blur/filter policy. */
export function hasBskyModerationCause(
    post: AppBskyFeedDefs.PostView,
    prefs: ModerationPrefs,
    userDid?: string,
): boolean {
    if (hasActorCause(post.author, prefs, userDid) || hasLabel(post.labels, post.author.did, prefs, userDid))
        return true;
    const quote = quoted(post.embed);
    if (prefs.hiddenPosts?.includes(post.uri)) return true;
    if (isBsky.embedRecordViewRecord(quote)) {
        if (
            prefs.hiddenPosts?.includes(quote.uri) ||
            hasActorCause(quote.author, prefs, userDid) ||
            hasLabel(quote.labels, quote.author.did, prefs, userDid)
        )
            return true;
    }
    if (isBsky.embedRecordViewBlocked(quote)) {
        const viewer = quote.author.viewer;
        if (viewer?.muted || viewer?.blocking || viewer?.blockedBy) return true;
    }
    if (post.author.did === userDid) return false;
    const record = isBsky.feedPost(post.record) ? post.record : undefined;
    if (
        record &&
        (recordMuted(record, post.author, prefs) || imagesMuted(record.embed, post.author, prefs, record.langs))
    )
        return true;
    if (isBsky.embedRecordView(post.embed) && isBsky.embedRecordViewRecord(quote) && isBsky.feedPost(quote.value)) {
        const value = quote.value;
        if (
            recordMuted(value, quote.author, prefs) ||
            imagesMuted(value.embed, quote.author, prefs, value.langs) ||
            externalMuted(value.embed, quote.author, prefs)
        )
            return true;
        if (isBsky.embedRecordWithMedia(value.embed)) {
            if (
                externalMuted(value.embed.media, quote.author, prefs) ||
                imagesMuted(value.embed.media, quote.author, prefs, isBsky.feedPost(value.record) ? value.langs : [])
            )
                return true;
        }
    } else if (externalMuted(post.embed, post.author, prefs)) return true;
    else if (isBsky.embedRecordWithMediaView(post.embed) && isBsky.embedRecordViewRecord(quote)) {
        if (isBsky.feedPost(quote.value) && recordMuted(quote.value, quote.author, prefs)) return true;
        if (
            imagesMuted(post.embed.media, quote.author, prefs, record?.langs) ||
            externalMuted(post.embed.media, quote.author, prefs)
        )
            return true;
    }
    return false;
}
