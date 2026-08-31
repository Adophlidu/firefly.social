import { describe, expect, it } from 'vitest';

import {
    extractPinnedTweet,
    extractTimelineTweets,
    extractTimelineUsers,
    extractTweetFromTweetResult,
    unwrapKooTweet,
} from '#/providers/koo/extractKooTimeline.js';
import { resolveKooEnvelope } from '#/providers/koo/resolveKooEnvelope.js';
import type { KooTweet, KooUser } from '#/providers/types/Koo.js';

function tweet(rest_id: string): KooTweet {
    return {
        rest_id,
        legacy: {
            full_text: rest_id,
            created_at: 'Wed Oct 05 20:12:00 +0000 2022',
            favorite_count: 0,
            reply_count: 0,
            retweet_count: 0,
        },
    };
}

function user(rest_id: string): KooUser {
    return { rest_id, legacy: { screen_name: rest_id, name: rest_id } };
}

describe('extractKooTimeline', () => {
    it('unwraps TweetWithVisibilityResults', () => {
        expect(unwrapKooTweet({ __typename: 'TweetWithVisibilityResults', tweet: tweet('1') })?.rest_id).toBe('1');
    });

    it('reads tweets from items and conversation modules', () => {
        const tweets = extractTimelineTweets({
            timeline: {
                instructions: [
                    {
                        type: 'TimelineAddEntries',
                        entries: [
                            {
                                content: {
                                    entryType: 'TimelineTimelineItem',
                                    itemContent: { itemType: 'TimelineTweet', tweet_results: { result: tweet('a') } },
                                },
                            },
                            {
                                content: {
                                    entryType: 'TimelineTimelineModule',
                                    items: [
                                        { item: { itemContent: { tweet_results: { result: tweet('b') } } } },
                                        {
                                            item: {
                                                itemContent: {
                                                    tweet_results: {
                                                        result: {
                                                            __typename: 'TweetWithVisibilityResults',
                                                            tweet: tweet('c'),
                                                        },
                                                    },
                                                },
                                            },
                                        },
                                    ],
                                },
                            },
                            { content: { entryType: 'TimelineTimelineCursor', cursorType: 'Bottom', value: 'next' } },
                        ],
                    },
                ],
            },
        });

        expect(tweets.map((item) => item.rest_id)).toEqual(['a', 'b', 'c']);
    });

    it('reads users from timeline items and skips who-to-follow modules', () => {
        const users = extractTimelineUsers({
            timeline: {
                instructions: [
                    {
                        type: 'TimelineAddEntries',
                        entries: [
                            {
                                content: {
                                    entryType: 'TimelineTimelineItem',
                                    itemContent: { itemType: 'TimelineUser', user_results: { result: user('1') } },
                                },
                            },
                            {
                                content: {
                                    entryType: 'TimelineTimelineModule',
                                    items: [{ item: { itemContent: { user_results: { result: user('suggested') } } } }],
                                },
                            },
                        ],
                    },
                ],
            },
        });

        expect(users.map((item) => item.rest_id)).toEqual(['1']);
    });

    it('reads comments that put instructions on result instead of timeline', () => {
        const tweets = extractTimelineTweets({
            instructions: [
                {
                    type: 'TimelineAddEntries',
                    entries: [
                        {
                            content: {
                                itemContent: { tweet_results: { result: tweet('comment') } },
                            },
                        },
                    ],
                },
            ],
        });

        expect(tweets.map((item) => item.rest_id)).toEqual(['comment']);
    });

    it('reads a pinned tweet from TimelinePinEntry', () => {
        const pinned = extractPinnedTweet({
            timeline: {
                instructions: [
                    {
                        type: 'TimelinePinEntry',
                        entry: {
                            content: { itemContent: { tweet_results: { result: tweet('pinned') } } },
                        },
                    },
                ],
            },
        });

        expect(pinned?.rest_id).toBe('pinned');
    });

    it('reads tweet-v2 and tweet-by-ids tweetResult shapes', () => {
        expect(extractTweetFromTweetResult({ result: tweet('one') })?.rest_id).toBe('one');
        expect(extractTweetFromTweetResult([{ result: tweet('two') }])?.rest_id).toBe('two');
    });
});

describe('resolveKooEnvelope', () => {
    it('returns result and cursor.bottom', () => {
        expect(
            resolveKooEnvelope({
                code: 0,
                data: { error: false, cursor: { bottom: 'NEXT', top: 'PREV' }, result: { ok: true } },
            }),
        ).toEqual({ result: { ok: true }, cursor: 'NEXT' });
    });

    it('throws when Koo reports an upstream error', () => {
        expect(() => resolveKooEnvelope({ code: 0, data: { error: true, result: {} } })).toThrow(
            'KooSocial upstream request failed',
        );
    });
});
