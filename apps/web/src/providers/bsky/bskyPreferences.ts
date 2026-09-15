import type { AppBskyActorDefs, ModerationPrefs } from '@atproto/api';

import { BskyType } from '#/providers/bsky/bskyEnums.js';
import { isBsky } from '#/providers/bsky/bskyTypes.js';
import { TID } from '#/providers/bsky/TID.js';

export const BSKY_LABELER_DID = 'did:plc:ar7c4by46qjdydhdevvrndac';

export function parseBskyPreferences(preferences: AppBskyActorDefs.Preferences): {
    savedFeeds: AppBskyActorDefs.SavedFeed[];
    interests: AppBskyActorDefs.InterestsPref;
    moderationPrefs: ModerationPrefs;
} {
    const moderationPrefs: ModerationPrefs = {
        adultContentEnabled: false,
        labels: { porn: 'hide', sexual: 'warn', nudity: 'ignore', 'graphic-media': 'warn' },
        labelers: [{ did: BSKY_LABELER_DID, labels: {} }],
        mutedWords: [],
        hiddenPosts: [],
    };
    let savedFeeds: AppBskyActorDefs.SavedFeed[] | undefined;
    let legacyFeeds: AppBskyActorDefs.SavedFeedsPref | undefined;
    let interests: AppBskyActorDefs.InterestsPref = { tags: [] };
    const labels: AppBskyActorDefs.ContentLabelPref[] = [];
    for (const pref of preferences) {
        if (isBsky.actorAdultContentPref(pref)) moderationPrefs.adultContentEnabled = pref.enabled;
        if (isBsky.actorContentLabelPref(pref)) labels.push(pref);
        if (isBsky.actorLabelersPref(pref))
            moderationPrefs.labelers = [
                { did: BSKY_LABELER_DID, labels: {} },
                ...pref.labelers.map((x) => ({ did: x.did, labels: {} })),
            ];
        if (isBsky.actorMutedWordsPref(pref)) moderationPrefs.mutedWords = pref.items;
        if (isBsky.actorHiddenPostsPref(pref)) moderationPrefs.hiddenPosts = pref.items;
        if (isBsky.actorInterestsPref(pref)) interests = pref;
        if (isBsky.actorSavedFeedsPrefV2(pref)) savedFeeds = pref.items;
        if (isBsky.actorSavedFeedsPref(pref)) legacyFeeds = pref;
    }

    for (const pref of labels) {
        const target = pref.labelerDid
            ? moderationPrefs.labelers.find((x) => x.did === pref.labelerDid)?.labels
            : moderationPrefs.labels;
        const visibility = pref.visibility === 'show' ? 'ignore' : pref.visibility;
        if (target && (visibility === 'ignore' || visibility === 'warn' || visibility === 'hide'))
            target[pref.label] = visibility === 'hide' ? 'hide' : visibility === 'warn' ? 'warn' : 'ignore';
    }

    for (const [old, current] of Object.entries({ gore: 'graphic-media', nsfw: 'porn', suggestive: 'sexual' })) {
        if (moderationPrefs.labels[old]) moderationPrefs.labels[current] = moderationPrefs.labels[old];
    }

    if (!savedFeeds) {
        savedFeeds = [{ id: TID.next().toString(), type: 'timeline', value: 'following', pinned: true }];

        for (const uri of new Set([...(legacyFeeds?.pinned ?? []), ...(legacyFeeds?.saved ?? [])])) {
            const collection = uri.split('/')[3];
            const type =
                collection === BskyType.FeedGenerator ? 'feed' : collection === BskyType.GraphList ? 'list' : undefined;
            if (type)
                savedFeeds.push({
                    id: TID.next().toString(),
                    type,
                    value: uri,
                    pinned: legacyFeeds?.pinned.includes(uri) ?? false,
                });
        }
    }
    return { savedFeeds, interests, moderationPrefs };
}

export function replaceSavedFeeds(
    preferences: AppBskyActorDefs.Preferences,
    items: AppBskyActorDefs.SavedFeed[],
): AppBskyActorDefs.Preferences {
    const sorted = [...items].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    const saved: AppBskyActorDefs.SavedFeedsPrefV2 & { $type: string } = {
        ...preferences.findLast(isBsky.actorSavedFeedsPrefV2),
        $type: BskyType.ActorSavedFeedsPrefV2,
        items: sorted,
    };
    const updated = [...preferences.filter((pref) => !isBsky.actorSavedFeedsPrefV2(pref)), saved];
    const legacy = preferences.findLast(isBsky.actorSavedFeedsPref);
    if (!legacy) return updated;
    // Preserve the SDK's backwards-compatible dual write for clients still using v1 feeds.
    const compatible = sorted.filter((feed) => feed.type === 'feed' || feed.type === 'list');
    return [
        ...updated.filter((pref) => !isBsky.actorSavedFeedsPref(pref)),
        {
            ...legacy,
            $type: BskyType.ActorSavedFeedsPref,
            saved: [...new Set([...legacy.saved, ...compatible.map((feed) => feed.value)])],
            pinned: [
                ...new Set([...legacy.pinned, ...compatible.filter((feed) => feed.pinned).map((feed) => feed.value)]),
            ],
        },
    ];
}
