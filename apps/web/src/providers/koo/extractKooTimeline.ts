import type {
    KooTimelineEntry,
    KooTimelineInstruction,
    KooTimelineItemContent,
    KooTimelineResult,
    KooTweet,
    KooTweetResult,
    KooTweetResultRef,
    KooUser,
} from '#/providers/types/Koo.js';

export function unwrapKooTweet(tweet?: KooTweetResult | null): KooTweet | null {
    if (!tweet) return null;
    if ('legacy' in tweet && tweet.legacy) return tweet;
    if ('tweet' in tweet) return tweet.tweet ?? null;
    return null;
}

export function unwrapKooUser(user?: KooUser | null): KooUser | null {
    if (!user?.rest_id) return null;
    if (user.__typename === 'UserUnavailable') return null;
    return user;
}

function tweetFromRef(ref?: KooTweetResultRef): KooTweet | null {
    return unwrapKooTweet(ref?.result);
}

function userFromContent(content?: KooTimelineItemContent): KooUser | null {
    return unwrapKooUser(content?.user_results?.result);
}

function tweetFromContent(content?: KooTimelineItemContent): KooTweet | null {
    return tweetFromRef(content?.tweet_results);
}

function collectEntryTweets(entry: KooTimelineEntry, tweets: KooTweet[]) {
    const content = entry.content;
    const tweet = tweetFromContent(content?.itemContent);
    if (tweet) tweets.push(tweet);

    for (const item of content?.items ?? []) {
        const nested = tweetFromContent(item.item?.itemContent);
        if (nested) tweets.push(nested);
    }
}

function collectEntryUsers(entry: KooTimelineEntry, users: KooUser[]) {
    const content = entry.content;
    if (content?.entryType === 'TimelineTimelineModule') return;
    const user = userFromContent(content?.itemContent);
    if (user) users.push(user);
}

function walkInstructions(
    instructions: KooTimelineInstruction[] | undefined,
    onEntry: (entry: KooTimelineEntry) => void,
) {
    for (const instruction of instructions ?? []) {
        if (instruction.entry) onEntry(instruction.entry);

        for (const entry of instruction.entries ?? []) onEntry(entry);
    }
}

function uniqueByRestId<T extends { rest_id: string }>(items: T[]): T[] {
    const seen = new Set<string>();
    return items.filter((item) => {
        if (seen.has(item.rest_id)) return false;
        seen.add(item.rest_id);
        return true;
    });
}

function timelineInstructions(result: KooTimelineResult) {
    return result.timeline?.instructions ?? result.instructions;
}

export function extractTimelineTweets(result: KooTimelineResult): KooTweet[] {
    const tweets: KooTweet[] = [];
    walkInstructions(timelineInstructions(result), (entry) => collectEntryTweets(entry, tweets));
    return uniqueByRestId(tweets);
}

export function extractTimelineUsers(result: KooTimelineResult): KooUser[] {
    const users: KooUser[] = [];
    walkInstructions(timelineInstructions(result), (entry) => collectEntryUsers(entry, users));
    return uniqueByRestId(users);
}

export function extractPinnedTweet(result: KooTimelineResult): KooTweet | null {
    for (const instruction of timelineInstructions(result) ?? []) {
        if (instruction.type !== 'TimelinePinEntry') continue;
        const tweet = tweetFromContent(instruction.entry?.content?.itemContent);
        if (tweet) return tweet;
    }

    return null;
}

export function extractTweetFromTweetResult(tweetResult?: KooTweetResultRef | KooTweetResultRef[]): KooTweet | null {
    if (Array.isArray(tweetResult)) return tweetFromRef(tweetResult[0]);
    return tweetFromRef(tweetResult);
}

export function extractTweetsFromTweetResult(tweetResult?: KooTweetResultRef | KooTweetResultRef[]): KooTweet[] {
    const refs = Array.isArray(tweetResult) ? tweetResult : tweetResult ? [tweetResult] : [];
    return uniqueByRestId(refs.map(tweetFromRef).filter((tweet): tweet is KooTweet => tweet !== null));
}
