import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import {
    extractPinnedTweet,
    extractTimelineTweets,
    extractTimelineUsers,
    extractTweetFromTweetResult,
    extractTweetsFromTweetResult,
    unwrapKooUser,
} from '#/providers/koo/extractKooTimeline.js';
import { resolveKooEnvelope } from '#/providers/koo/resolveKooEnvelope.js';
import type { Response } from '#/providers/types/Firefly.js';
import type {
    KooEnvelope,
    KooTimelineResult,
    KooTweet,
    KooTweetPage,
    KooTweetV2Result,
    KooUser,
    KooUserByUsernameResult,
    KooUserPage,
    KooUsersByIdsResult,
} from '#/providers/types/Koo.js';
import { settings } from '#/settings/index.js';

interface ListOptions {
    count?: string;
    cursor?: string;
}

async function request<T>(
    path: string,
    query: Record<string, string | undefined>,
): Promise<{ result: T; cursor?: string }> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, `/v1/twitter/${path}`, query);
    const response = await fireflySessionHolder.fetch<Response<KooEnvelope<T>>>(url);
    return resolveKooEnvelope(response);
}

async function getTimelineUsers(path: string, query: Record<string, string | undefined>): Promise<KooUserPage> {
    const { result, cursor } = await request<KooTimelineResult>(path, query);
    return { users: extractTimelineUsers(result), nextCursor: cursor };
}

async function getTimelineTweets(path: string, query: Record<string, string | undefined>): Promise<KooTweetPage> {
    const { result, cursor } = await request<KooTimelineResult>(path, query);
    return { tweets: extractTimelineTweets(result), nextCursor: cursor };
}

class KooAPI {
    async getUser(username: string): Promise<KooUser | null> {
        const { result } = await request<KooUserByUsernameResult>('user', { username });
        return unwrapKooUser(result.data?.user?.result);
    }

    async getUsers(ids: string[]): Promise<KooUser[]> {
        const { result } = await request<KooUsersByIdsResult>('get-users', { users: ids.join(',') });
        return (result.data?.users ?? []).flatMap((item) => {
            const user = unwrapKooUser(item.result);
            return user ? [user] : [];
        });
    }

    getFollowers(user: string, options?: ListOptions) {
        return getTimelineUsers('followers', { user, ...options });
    }

    getFollowings(user: string, options?: ListOptions) {
        return getTimelineUsers('followings', { user, ...options });
    }

    getRetweets(pid: string, options?: ListOptions) {
        return getTimelineUsers('retweets', { pid, ...options });
    }

    getUserTweets(user: string, options?: ListOptions) {
        return getTimelineTweets('user-tweets', { user, ...options });
    }

    getUserRepliesV2(user: string, options?: ListOptions) {
        return getTimelineTweets('user-replies-v2', { user, ...options });
    }

    getUserMedia(user: string, options?: ListOptions) {
        return getTimelineTweets('user-media', { user, ...options });
    }

    getComments(pid: string, options?: ListOptions) {
        return getTimelineTweets('comments', { pid, ...options });
    }

    getQuotes(pid: string, options?: ListOptions) {
        return getTimelineTweets('quotes', { pid, ...options });
    }

    async getTweetV2(pid: string): Promise<KooTweet | null> {
        const { result } = await request<KooTweetV2Result>('tweet-v2', { pid });
        return extractTweetFromTweetResult(result.tweetResult);
    }

    async getTweetsByIds(ids: string[]): Promise<KooTweet[]> {
        const { result } = await request<KooTweetV2Result>('tweet-by-ids', { tweetIds: ids.join(',') });
        return extractTweetsFromTweetResult(result.tweetResult);
    }

    async getPinnedUserTweet(user: string): Promise<KooTweet | null> {
        const { result } = await request<KooTimelineResult>('user-tweets', { user, count: '1' });
        return extractPinnedTweet(result);
    }

    searchUsers(query: string, options?: ListOptions) {
        return getTimelineUsers('search-v2', { query, type: 'People', ...options });
    }

    searchTweets(query: string, type: 'Latest' | 'Top', options?: ListOptions) {
        return getTimelineTweets('search-v2', { query, type, ...options });
    }
}

export const KooAPIProvider = new KooAPI();
