import { EMPTY_LIST } from '@dimensiondev/constants';
import { SessionType } from '@dimensiondev/enums';
import { NotFoundError, NotImplementedError } from '@dimensiondev/utils/error';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { AddLikeStatusToTwitterPosts } from '#/decorators/AddLikeStatusToTwitterPosts.js';
import { isNumericalProfileId } from '#/helpers/isNumericalProfileId.js';
import { patchPostClientToFirefly, patchPostsClientToFirefly } from '#/helpers/patchPostClientToFirefly.js';
import { formatTwitterPostFromKoo } from '#/providers/koo/formatTwitterPostFromKoo.js';
import { formatTwitterProfileFromKoo } from '#/providers/koo/formatTwitterProfileFromKoo.js';
import { KooAPIProvider } from '#/providers/koo/Koo.js';
import type { TwitterSession } from '#/providers/twitter/Session.js';
import type { Account } from '#/providers/types/Account.js';
import type { NotificationSettings } from '#/providers/types/Firefly.js';
import type { KooTweetPage, KooUserPage } from '#/providers/types/Koo.js';
import type { Session } from '#/providers/types/Session.js';
import type {
    Channel,
    Friendship,
    Notification,
    Post,
    Profile,
    ProfileBadge,
    ProfileEditable,
    ProfileForSignup,
    Provider,
} from '#/providers/types/SocialMedia.js';

@AddLikeStatusToTwitterPosts()
class KooSocialMedia implements Provider {
    get type() {
        return SessionType.Twitter;
    }

    private async paginatedProfiles(
        fetcher: (cursor?: string) => Promise<KooUserPage>,
        indicator?: PageIndicator,
    ): Promise<Pageable<Profile, PageIndicator>> {
        const pageable = await runInSafeAsync(async () => {
            const { users, nextCursor } = await fetcher(indicator?.id);
            const data = users.map(formatTwitterProfileFromKoo);
            return createPageable(
                data,
                createIndicator(indicator),
                nextCursor ? createNextIndicator(indicator, nextCursor) : undefined,
            );
        });
        return pageable ?? createPageable(EMPTY_LIST, createIndicator(indicator));
    }

    private async paginatedPosts(
        fetcher: (cursor?: string) => Promise<KooTweetPage>,
        indicator?: PageIndicator,
    ): Promise<Pageable<Post, PageIndicator>> {
        const pageable = await runInSafeAsync(async () => {
            const { tweets, nextCursor } = await fetcher(indicator?.id);
            const data = await patchPostsClientToFirefly(tweets.map(formatTwitterPostFromKoo));
            return createPageable(
                data,
                createIndicator(indicator),
                nextCursor ? createNextIndicator(indicator, nextCursor) : undefined,
            );
        });
        return pageable ?? createPageable(EMPTY_LIST, createIndicator(indicator));
    }

    async getFriendship(profileId: string): Promise<Friendship | null> {
        const [user] = await KooAPIProvider.getUsers([profileId]);
        if (!user) return null;
        const profile = formatTwitterProfileFromKoo(user);
        return {
            isFollowing: Boolean(profile.viewerContext?.following),
            isFollowedBack: Boolean(profile.viewerContext?.followedBy),
        };
    }

    blockChannel(channelId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    unblockChannel(channelId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    getBlockedChannels(indicator?: PageIndicator): Promise<Pageable<Channel, PageIndicator>> {
        throw new NotImplementedError();
    }

    commentPost(postId: string, post: Post): Promise<{ postId: string }> {
        throw new NotImplementedError();
    }

    collectPost(postId: string, collectionId?: string): Promise<void> {
        throw new NotImplementedError();
    }

    getHiddenComments(postId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    actPost(postId: string, options: unknown): Promise<void> {
        throw new NotImplementedError();
    }

    getPostsBeMentioned(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getPostsLiked(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getPostsReplies(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        return this.getRepliesPostsByProfileId(profileId, indicator);
    }

    getFollowers(profileId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        return this.paginatedProfiles((cursor) => KooAPIProvider.getFollowers(profileId, { cursor }), indicator);
    }

    getFollowings(profileId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        return this.paginatedProfiles((cursor) => KooAPIProvider.getFollowings(profileId, { cursor }), indicator);
    }

    getMutualFollowers(profileId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        throw new NotImplementedError();
    }

    async isFollowedByMe(profileId: string): Promise<boolean> {
        const friendship = await this.getFriendship(profileId);
        return Boolean(friendship?.isFollowing);
    }

    async isFollowingMe(profileId: string): Promise<boolean> {
        const friendship = await this.getFriendship(profileId);
        return Boolean(friendship?.isFollowedBack);
    }

    getSuggestedFollows(
        _includeFollowingStatus?: boolean,
        _locale?: unknown,
        indicator?: PageIndicator,
    ): Promise<Pageable<Profile, PageIndicator>> {
        throw new NotImplementedError();
    }

    discoverPostsById(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getNotifications(
        _highSignalFilter?: boolean,
        indicator?: PageIndicator,
    ): Promise<Pageable<Notification, PageIndicator>> {
        throw new NotImplementedError();
    }

    async getNotificationSettings(): Promise<NotificationSettings> {
        throw new NotImplementedError();
    }

    async setNotificationSettings(settings: NotificationSettings): Promise<boolean> {
        throw new NotImplementedError();
    }

    searchProfiles(q: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        return this.paginatedProfiles((cursor) => KooAPIProvider.searchUsers(q, { cursor }), indicator);
    }

    getChannelTrendingPosts(channel: Channel, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getChannelById(channelId: string): Promise<Channel> {
        throw new NotImplementedError();
    }

    getChannelsByIds(ids: string[]): Promise<Channel[]> {
        throw new NotImplementedError();
    }

    getChannelByHandle(channelHandle: string): Promise<Channel> {
        throw new NotImplementedError();
    }

    getChannelsByProfileId(profileId: string, indicator?: PageIndicator): Promise<Pageable<Channel, PageIndicator>> {
        throw new NotImplementedError();
    }

    discoverChannels(indicator?: PageIndicator): Promise<Pageable<Channel, PageIndicator>> {
        throw new NotImplementedError();
    }

    getPostsByChannelId(channelId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getPostsByChannelHandle(channelHandle: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getChannelMembers(channelId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        throw new NotImplementedError();
    }

    getChannelFollowers(channelId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        throw new NotImplementedError();
    }

    searchChannels(q: string, indicator?: PageIndicator): Promise<Pageable<Channel, PageIndicator>> {
        throw new NotImplementedError();
    }

    getLikeReactors(postId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        throw new NotImplementedError();
    }

    getRepostReactors(postId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        return this.paginatedProfiles((cursor) => KooAPIProvider.getRetweets(postId, { cursor }), indicator);
    }

    getPostsQuoteOn(postId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        return this.paginatedPosts((cursor) => KooAPIProvider.getQuotes(postId, { cursor }), indicator);
    }

    async getProfilesByIds(ids: string[]): Promise<Profile[]> {
        if (!ids.length) return EMPTY_LIST;
        const users = await KooAPIProvider.getUsers(ids);
        return users.map(formatTwitterProfileFromKoo);
    }

    follow(profileId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    unfollow(profileId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    discoverPosts(indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    async getPostById(postId: string): Promise<Post> {
        const tweet = await KooAPIProvider.getTweetV2(postId);
        if (!tweet) throw new NotFoundError(`The twitter post not found with id: ${postId}`);
        return patchPostClientToFirefly(formatTwitterPostFromKoo(tweet));
    }

    async getProfileById(profileId: string): Promise<Profile> {
        const [user] = await KooAPIProvider.getUsers([profileId]);
        if (!user) throw new NotFoundError(`The twitter profile not found with id: ${profileId}`);
        return formatTwitterProfileFromKoo(user);
    }

    async getProfileByHandle(handle: string): Promise<Profile> {
        const user = await KooAPIProvider.getUser(handle);
        if (!user) throw new NotFoundError(`The twitter profile not found with handle: ${handle}`);
        return formatTwitterProfileFromKoo(user);
    }

    async getProfileByIdOrHandle(profileIdOrHandle: string): Promise<Profile> {
        if (isNumericalProfileId(profileIdOrHandle)) {
            const profile = await runInSafeAsync(() => this.getProfileById(profileIdOrHandle));
            if (profile) return profile;
        }
        return this.getProfileByHandle(profileIdOrHandle);
    }

    getProfileBySession(session: Session): Promise<Profile> {
        const { profileId } = session as TwitterSession;
        return this.getProfileById(profileId);
    }

    getCollectedPostsByProfileId(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getPostsByProfileId(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        return this.paginatedPosts((cursor) => KooAPIProvider.getUserTweets(profileId, { cursor }), indicator);
    }

    getLikedPostsByProfileId(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    getRepliesPostsByProfileId(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        return this.paginatedPosts((cursor) => KooAPIProvider.getUserRepliesV2(profileId, { cursor }), indicator);
    }

    getCommentsById(postId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        return this.paginatedPosts(async (cursor) => {
            const page = await KooAPIProvider.getComments(postId, { cursor });
            return { tweets: page.tweets.filter((tweet) => tweet.rest_id !== postId), nextCursor: page.nextCursor };
        }, indicator);
    }

    async getThreadByPostId(postId: string): Promise<Post[]> {
        const tweet = await KooAPIProvider.getTweetV2(postId);
        if (!tweet) throw new NotFoundError(`The twitter post not found with id: ${postId}`);
        const { tweets } = await KooAPIProvider.getComments(postId);
        const thread = [tweet, ...tweets.filter((item) => item.rest_id !== postId)];
        return patchPostsClientToFirefly(thread.map(formatTwitterPostFromKoo));
    }

    async quotePost(postId: string, post: Post): Promise<{ postId: string }> {
        throw new NotImplementedError();
    }

    async publishPost(post: Post): Promise<{ postId: string }> {
        throw new NotImplementedError();
    }

    deletePost(tweetId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    likePost(postId: string): Promise<void> {
        throw new NotImplementedError();
    }

    unlikePost(postId: string): Promise<void> {
        throw new NotImplementedError();
    }

    blockProfile(profileId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    unblockProfile(profileId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    getBlockedProfiles(indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>> {
        throw new NotImplementedError();
    }

    bookmark(tweetId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    unbookmark(tweetId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    getBookmarks(indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        throw new NotImplementedError();
    }

    reportProfile(profileId: string): Promise<boolean> {
        throw new NotImplementedError();
    }

    reportPost(post: Post): Promise<boolean> {
        throw new NotImplementedError();
    }

    updateProfile(profile: ProfileEditable): Promise<boolean> {
        throw new NotImplementedError();
    }

    getProfileBadges(profile: Profile): Promise<ProfileBadge[]> {
        throw new NotImplementedError();
    }

    joinChannel(channel: Channel): Promise<boolean> {
        throw new NotImplementedError();
    }

    leaveChannel(channel: Channel): Promise<boolean> {
        throw new NotImplementedError();
    }

    async getPinnedPost(profileId: string): Promise<Post | null> {
        const tweet = await KooAPIProvider.getPinnedUserTweet(profileId);
        if (!tweet) return null;
        return patchPostClientToFirefly(formatTwitterPostFromKoo(tweet));
    }

    decryptPost(post: Post): Promise<Post> {
        throw new NotImplementedError();
    }

    getMediaPostsByProfileId(profileId: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        return this.paginatedPosts((cursor) => KooAPIProvider.getUserMedia(profileId, { cursor }), indicator);
    }

    searchPosts(q: string, fullMatch?: boolean, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
        return this.paginatedPosts(
            (cursor) => KooAPIProvider.searchTweets(q, fullMatch ? 'Latest' : 'Top', { cursor }),
            indicator,
        );
    }

    async createAccount(profile: ProfileForSignup): Promise<Account> {
        throw new NotImplementedError();
    }
}

export { KooSocialMedia };
export const kooSocialMediaProvider = new KooSocialMedia();
