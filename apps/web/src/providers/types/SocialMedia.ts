import type { BlobRef } from '@atproto/api';
import type {
    AttachmentType,
    BookmarkType,
    FireflyPlatform,
    Locale,
    NetworkType,
    NotificationType,
    PostType,
    ProfileSource,
    RestrictionType,
    SessionType,
    SocialSource,
} from '@dimensiondev/enums';
import type { FireflyIdentity, WalletProfile } from '@dimensiondev/types/firefly';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import type { MetadataAttribute } from '@lens-protocol/client';

import type { Account } from '#/providers/types/Account.js';
import type {
    NotificationSettings,
    PolymarketRewardNotification,
    ScheduleNotification,
    TipsNotification,
    UnifiedNotification,
} from '#/providers/types/Firefly.js';
import type { Poll } from '#/providers/types/Poll.js';
import type { Session } from '#/providers/types/Session.js';
import type { KlipyPlayerSlugs } from '#/types/gif.js';
import type { RedPacketPayload } from '#/types/rp.js';

export enum ReactionType {
    Upvote = 'Upvote', // aka. like
}

export enum ProfileStatus {
    Active = 'active',
    Inactive = 'inactive',
}

interface Tag {
    tagId: string;
    label: string;
}

export interface Friendship {
    isFollowing: boolean;
    isFollowedBack: boolean;
}

interface ProfileChannel {
    id: string;
    imageURL?: string;
    name: string;
}

export interface Profile {
    /** fid for Farcaster, twitter id for Twitter */
    profileId: string;
    /** the source of profile's session */
    profileSource: ProfileSource;
    /** the social media source that the profile belongs to */
    source: SocialSource;
    displayName: string;
    handle: string;
    fullHandle: string;
    pfp: string;
    bio?: string;
    bioContext?: {
        mentions?: FireflyIdentity[];
        channels?: ProfileChannel[];
    };
    address?: string;
    followerCount: number;
    followingCount: number;
    status: ProfileStatus;
    tags?: Tag[];
    verified: boolean;
    /** Twitter only */
    protected?: boolean;
    signless?: boolean;
    viewerContext?: {
        following?: boolean;
        followedBy?: boolean;
        /** Whether the viewer is muting this profile. */
        muting?: boolean;
        /** Whether the viewer is blocking this profile. */
        blocking?: boolean;
        /** like Twitter's follow request sent */
        followPending?: boolean;
    };
    ownedBy?: {
        networkType: NetworkType;
        address: string;
    };
    /** @deprecated flag the power user - farcaster only */
    isPowerUser?: boolean;
    isProUser?: boolean;
    website?: string;
    location?: string;
    /** lens only */
    profileType?: 'AccountManaged' | 'AccountOwned';
    canFollow?: boolean;
    canUnfollow?: boolean;
    /** FIFA camp country code; when set with logo, show camp avatar frame */
    fifaCampCountryCode?: string;
    /** FIFA camp flag image URL from camp/check API */
    fifaCampCountryLogo?: string;
    __lazy__?: boolean;
}

export interface ProfileLike {
    source: SocialSource;
    profileId: string;
    handle: string;
}

export type ProfileEditable = Partial<Pick<Profile, 'pfp' | 'bio' | 'location' | 'website' | 'displayName'>>;

export type ProfileForSignup = Partial<Pick<Profile, 'displayName' | 'handle' | 'bio' | 'pfp'>>;

export interface MediaObject {
    title?: string;
    mimeType?: string;
    // for twitter media_id
    id?: string;
    url: string;
    // for bsky
    blobRef?: BlobRef;
    type?: AttachmentType.Image | AttachmentType.Video;
    width?: number;
    height?: number;
    /** KLIPY video file slugs, needed to build a playable Bluesky GIF embed. */
    gifPlayerSlugs?: KlipyPlayerSlugs;
}

export interface Attachment {
    type: AttachmentType;
    uri: string;
    coverUri?: string;
    artist?: string;
    title?: string;
    width?: number;
    height?: number;
}

/**
 * Why an interaction (reply/repost) is blocked, and whether it can be unblocked
 * by the current account. Lens-only for now (post rule validation failed).
 */
export interface PostInteractionRestriction {
    /** The restriction is a club (Lens group) membership gate the user can join. */
    clubGated: boolean;
    /** The club/group address to join, present when `clubGated` is true. */
    clubAddress?: string;
}

export interface Post {
    /**
     * For Farcaster, it's hash of the cast.
     * For Lens, it's id of the publication, which is different from post id.
     * TODO id for Twitter
     */
    publicationId: string;
    type?: PostType;
    /** It's `hash` for Farcaster */
    postId: string;
    /** lens v3 */
    slug?: string;
    parentPostId?: string;
    parentContentURI?: string;
    rootPostId?: string;
    rootContentURI?: string;
    parentAuthor?: Profile;
    /** time in milliseconds */
    timestamp?: number;
    author: Profile;
    reporter?: Profile;
    mediaObjects?: MediaObject[];
    permalink?: string;
    parentPermalink?: string;
    moderator?: Profile;
    moderationReasons?: string[];
    isHidden?: boolean;
    isEncrypted?: boolean;
    isModerated?: boolean;
    restrictions?: RestrictionType[];
    metadata: {
        locale: string;
        description?: string;
        /** Lens metadata tags (used by LPT-1 Orb comments). */
        tags?: string[];
        /** Lens metadata attributes (e.g. LPT-1 position data). */
        attributes?: MetadataAttribute[];
        content: {
            content?: string;
            /** Post content that has been truncated links at the end */
            truncatedContent?: string;
            /**
             * The primary asset of the post.
             */
            asset?: Attachment;
            /**
             * The full list of attachments of the post. (must include the primary asset)
             */
            attachments?: Attachment[];
            /**
             * The oembed url at the bottom of the post.
             */
            oembedUrl?: string;
            /**
             * The full list of oembed urls of the post.
             */
            oembedUrls?: string[];
        } | null;
        contentURI?: string;
        article?: {
            cover?: string;
            title: string;
            content?: string;
        };
        rpPayload?: RedPacketPayload | null;
    };
    stats?: {
        comments: number;
        mirrors: number;
        quotes?: number;
        /** Like count */
        reactions: number;
        bookmarks?: number;
        countOpenActions?: number;
        views?: number;
    };
    mirrors?: Profile[];
    reactions?: Profile[];
    canComment?: boolean;
    canMirror?: boolean;
    /** Why replying is blocked when `canComment` is false (Lens club gate, etc.). */
    replyRestriction?: PostInteractionRestriction;
    /** Why reposts are blocked when `canMirror` is false (Lens club gate, etc.). */
    repostRestriction?: PostInteractionRestriction;
    canAct?: boolean;
    canDecrypt?: boolean;
    mentions?: Array<Pick<Profile, 'handle' | 'fullHandle' | 'source' | 'profileId'>>;
    canQuote?: boolean;
    hasMirrored?: boolean;
    hasLiked?: boolean;
    hasActed?: boolean;
    hasQuoted?: boolean;
    hasBookmarked?: boolean;
    hasReported?: boolean;
    hasPoll?: boolean;
    source: SocialSource;
    isThread?: boolean;
    commentLoadable?: boolean;

    /**
     * Sometimes we need to render a thread, and we currently support up to three level.
     * root
     * |
     * commentOn
     * |
     * post
     *
     * As shown above, `root` represents the start of the thread.
     * the current post itself represents the end of the thread.
     * and `commentOn` represents the post to which the current post is a reply.
     */
    commentOn?: Post;
    root?: Post;
    quoteOn?: Post;
    mirrorOn?: Post;
    comments?: Post[];
    embedPosts?: Post[];
    channel?: Channel;
    poll?: Poll;
    /**
     * Lens only
     * To mirror a post on momoka, need to invoke with the client method mirrorOnMomoka
     */
    momoka?: {
        proof: string;
    };
    /**
     * Lens only
     * If the current post type is Comment, this field is the first comment in this comment list.
     */
    firstComment?: Post;
    /**
     * Farcaster Only
     * Used to add a post to the corresponding channel, like 'firefly-garden'
     */
    parentChannelKey?: string;
    /**
     * Farcaster Only
     * Used to add a post to the corresponding channel, like channel
     */
    parentChannelUrl?: string;

    /**
     * Farcaster Only
     * The API of Firefly will return a "threads" field indicating that this is a thread post.
     * The "threads" contains the second and third levels of threads.
     */
    threads?: Post[];
    sendFrom?: {
        displayName?: string;
        name?: string;
        id?: string;
    };

    /**
     * Lens Only
     * Used to act a post
     */
    collectModule?: {
        collectedCount: number;
        collectLimit?: number;
        assetAddress?: string;
        currency?: string;
        usdPrice?: string;
        amount?: number;
        referralFee?: number;
        followerOnly?: boolean;
        contract: {
            address?: string;
            chainId?: number;
        };
        endsAt?: string | null;
        // Lens Only
        type?: string;
    };
    partialContent?: string;
    fullContent?: string;
    groups?: Array<{
        name: string;
        id: string;
    }>;
    /** Post from tako could be incomplete, the full content is stored in embedded ipfs */
    incomplete?: boolean;
    /** IPFS URL for externally hosted full content when `incomplete` is true (Tako posts) */
    externalHostedContentUrl?: string;
    /** Firefly long article URL detected from trailing link in Bluesky posts */
    fireflyArticleUrl?: string;

    // ! Just for posts from truth-social
    isTruthSocial?: boolean;
    retruthed?: boolean;

    // ! Just for posts from nitter (X/Twitter)
    isAd?: boolean;
    isAI?: boolean;
}

export interface DiscoverPostsOptions {
    withSession?: boolean;
}

interface Comment {
    commentId: string;
    /** time in milliseconds */
    timestamp: number;
    author: Profile;
    for: Post;
    profilesMentioned?: Profile[];
    hashTagsMentioned?: string[];
}

interface BaseNotification {
    notificationId: string;
    source: SocialSource;
    /** time in milliseconds */
    timestamp?: number;
}

export interface MirrorNotification extends BaseNotification {
    type: NotificationType.Mirror;
    mirrors: Profile[];
    post?: Post | null;
}

export interface QuoteNotification extends BaseNotification {
    type: NotificationType.Quote;
    quote: Post;
    post: Post;
}

export interface ReactionNotification extends BaseNotification {
    type: NotificationType.Reaction;
    reactors: Profile[];
    post?: Post | null;
}

export interface CommentNotification extends BaseNotification {
    type: NotificationType.Comment;
    comment?: Post | null;
    post?: Post | null;
}

export interface FollowNotification extends BaseNotification {
    type: NotificationType.Follow;
    followers: Profile[];
}

export interface MentionNotification extends BaseNotification {
    type: NotificationType.Mention;
    post?: Post | null;
}

interface ActedNotification extends BaseNotification {
    type: NotificationType.Act;
    post: Post;
    actions: Profile[];
}

export type Notification =
    | MirrorNotification
    | QuoteNotification
    | ReactionNotification
    | CommentNotification
    | FollowNotification
    | MentionNotification
    | ActedNotification
    | TipsNotification
    | ScheduleNotification
    | PolymarketRewardNotification
    | UnifiedNotification;

export type ChannelMembershipStatus =
    | 'joined'
    | 'join'
    | 'requestToJoin'
    | 'pendingRequest'
    | 'pendingRequestRejected'
    | 'notEligible';

export interface Channel {
    source: SocialSource;
    id: string;
    name: string;
    description?: string;
    imageUrl: string;
    url: string;
    parentUrl: string;
    followerCount: number;
    mutualFollowerCount?: number;
    /** time in milliseconds */
    timestamp: number;
    lead?: Profile;
    hosts?: Profile[];
    blocked?: boolean;
    // joined or followed by the current user
    isMember?: boolean;
    canJoin?: boolean;
    canLeave?: boolean;
    membershipStatus?: ChannelMembershipStatus;
    // if true, cant post to this channel
    unavailable?: boolean;
    // lens only
    feedId?: string;
    // lazy load owner for Lens
    ownerId?: string;
    // lazy load channel for Lens
    __lazy__?: boolean;
}

export interface ProfileBadge {
    source: SocialSource;
    href?: string;
    icon?: string;
    color?: string;
    description?: string;
}

export enum ProfileBadgePresetColors {
    TwitterBlue = 'twitter-blue',
    TwitterGold = 'twitter-gold',
    TwitterGray = 'twitter-gray',
}

export interface Provider {
    type: SessionType;

    /**
     * Publishes a post.
     *
     * @param post The post to be published.
     * @returns A promise that resolves to post id.
     */
    publishPost: (post: Post, signal?: AbortSignal) => Promise<{ postId: string; contentURI?: string }>;

    /**
     * Delete a post with the specified post ID.
     *
     * @param postId The ID of the post to delete.
     * @returns
     */
    deletePost: (postId: string) => Promise<boolean>;

    /**
     * Mirrors a post with the specified post ID.
     *
     * @param postId The ID of the post to mirror.
     * @param authorId The ID of the author of the post to mirror.
     * @returns A promise that resolves to post id.
     */
    mirrorPost?: (postId: string, authorId?: number) => Promise<string>;

    /**
     * Undo mirror a post with the specified post ID.
     *
     * @param postId The ID of the post to unmirror.
     * @param authorId The ID of the author of the post to unmirror.
     * @returns A promise that resolves to void.
     */
    unmirrorPost?: (postId: string, authorId?: number) => Promise<void>;

    /**
     * Quotes a post with the specified post ID and an introduction.
     *
     * @param postId The ID of the post to quote.
     * @param post The introduction post for the quote.
     * @param authorId The ID of the author of the post to quote.
     * @returns A promise that resolves to post id.
     */
    quotePost?: (
        postId: string,
        post: Post,
        authorId?: number,
        signal?: AbortSignal,
    ) => Promise<{ postId: string; contentURI?: string }>;

    /**
     * Comments on a post with the specified post ID and comment text.
     *
     * @param postId The ID of the post to comment on.
     * @param post The comment post.
     * @returns A promise that resolves to comment id.
     */
    commentPost: (postId: string, post: Post, signal?: AbortSignal) => Promise<{ postId: string; contentURI?: string }>;

    /**
     * Collects a post with the specified post ID.
     *
     * @param postId The ID of the post to collect.
     * @param collectionId The ID of the collection to collect the post to.
     * @returns A promise that resolves to void.
     */
    collectPost?: (postId: string, collectionId?: string) => Promise<void>;

    /**
     * Act a post with the specified post ID.
     */
    actPost: (postId: string, options: unknown) => Promise<void>;

    /**
     * Likes a post with the specified post ID.
     *
     * @param postId The ID of the post to like.
     * @param authorId The ID of the author of the post to like.
     * @returns A promise that resolves to a Reaction object.
     */
    likePost: (postId: string, authorId?: number) => Promise<void>;

    /**
     * Removes a like from a post with the specified post ID.
     *
     * @param postId The ID of the post to unlike.
     * @param authorId The ID of the author of the post to unlike.
     * @returns A promise that resolves to void.
     */
    unlikePost: (postId: string, authorId?: number) => Promise<void>;

    /**
     * @params ids Array of profile id
     */
    getProfilesByIds: (ids: string[]) => Promise<Profile[]>;

    /**
     * @params ids Array of channel id
     * @returns A promise that resolves to Channels array by ids.
     */
    getChannelsByIds: (ids: string[]) => Promise<Channel[]>;

    /**
     * Retrieves a user's profile by their profile ID or handle.
     *
     * @param {string} profileIdOrHandle - The unique identifier or handle for the profile to be retrieved.
     * @param {boolean} [includeGraphStats] - Optional flag to include graph stats.
     * @returns {Promise<Profile>} A promise that resolves to a Profile object.
     */
    getProfileByIdOrHandle: (profileIdOrHandle: string, includeGraphStats?: boolean) => Promise<Profile>;

    /**
     * Retrieves a user's profile by their profile ID.
     *
     * @param profileId The ID of the user's profile.
     * @param includeGraphStats Optional flag to include graph stats.
     * @returns A promise that resolves to a Profile object.
     */
    getProfileById: (profileId: string, includeGraphStats?: boolean) => Promise<Profile>;

    /**
     * Retrieves a user's profile by their handle.
     *
     * @param handle The handle of the user's profile.
     * @param includeGraphStats Optional flag to include graph stats.
     * @returns
     */
    getProfileByHandle: (handle: string, includeGraphStats?: boolean) => Promise<Profile>;

    /**
     * Retrieves a user's profile by their session.
     * (This api will be used for validating the session.)
     */
    getProfileBySession: (session: Session) => Promise<Profile>;

    /**
     * Retrieves a post by its post ID.
     * (This api must be implemented for cross posting to work properly.)
     *
     * @param postId The ID of the post to retrieve.
     * @returns A promise that resolves to a Post object.
     */
    getPostById: (postId: string) => Promise<Post>;

    /**
     * Retrieves a channel by its channel ID.
     * @param channelId
     * @param includeFollowingStatus
     * @param ownerId
     * @param viewerProfileId is used to provide optimistic membership status override
     * @returns
     */
    getChannelById: (
        channelId: string,
        includeFollowingStatus?: boolean,
        ownerId?: string,
        viewerProfileId?: string,
    ) => Promise<Channel>;

    /**
     * Retrieves a channel by its channel handle.
     * @param channelHandle
     * @returns
     */
    getChannelByHandle: (channelHandle: string, includeFollowingStatus?: boolean) => Promise<Channel>;

    /**
     * Retrieves user's attended channels by profile ID.
     * @param profileId
     * @returns
     */
    getChannelsByProfileId: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Channel, PageIndicator>>;

    /**
     * Retrieves trending posts of given channel.
     * @param channel
     * @param indicator
     */
    getChannelTrendingPosts(channel: Channel, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>>;

    /**
     * Retrieves members of given channel.
     * @param channelId
     * @param indicator
     */
    getChannelMembers(channelId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>>;

    /**
     * Retrieves followers of given channel.
     * @param channelId
     * @param indicator
     */
    getChannelFollowers(channelId: string, indicator?: PageIndicator): Promise<Pageable<Profile, PageIndicator>>;

    /**
     * Retrieves comments by post ID.
     * @param postId The ID of the post to retrieve.
     * @returns A promise that resolves to Comments list.
     */
    getCommentsById: (postId: string, indicator?: PageIndicator) => Promise<Pageable<Post, PageIndicator>>;

    /**
     * Retrieves Firefly LPT-1 Orb comments for a given Polymarket event (Lens-only).
     */
    getOrbCommentsByEvent?: (eventSlug: string, indicator?: PageIndicator) => Promise<Pageable<Post, PageIndicator>>;

    /**
     * Retrieves recent posts in reverse chronological order.
     *
     * @param indicator Optional PageIndicator for pagination.
     * @param signal Optional AbortSignal
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    discoverPosts: (
        indicator?: PageIndicator,
        signal?: AbortSignal,
        options?: DiscoverPostsOptions,
    ) => Promise<Pageable<Post>>;

    /**
     * Retrieves trending channels.
     * @param indicator
     * @param viewerProfileId is used to provide optimistic membership status override
     * @returns
     */
    discoverChannels: (indicator?: PageIndicator, viewerProfileId?: string) => Promise<Pageable<Channel>>;

    /**
     * Retrieves recent post by a specific profile id.
     * @param profileId The ID of the profile.
     * @param indicator Optional PageIndicator for pagination.
     * @param signal Optional AbortSignal
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    discoverPostsById: (profileId: string, indicator?: PageIndicator, signal?: AbortSignal) => Promise<Pageable<Post>>;

    /**
     * Retrieves posts by a specific profile ID.
     *
     * @param profileId The ID of the profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    getPostsByProfileId: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves media posts by a specific profile ID.
     */
    getMediaPostsByProfileId: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post, PageIndicator>>;

    /**
     * Retrieves collected posts by a specific profile ID.
     * @param profileId
     * @param indicator
     * @returns
     */
    getCollectedPostsByProfileId: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves liked posts by a specific profile ID.
     * @param profileId The ID of the profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    getLikedPostsByProfileId: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     *  Retrieves replies posts by a specific profile ID.
     * @param profileId The ID of the profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    getRepliesPostsByProfileId: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves posts in a specific channel by ID.
     * @param channelId
     * @param indicator
     * @returns
     */
    getPostsByChannelId: (channelId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves posts in a specific channel by handle.
     * @param channelHandle
     * @param indicator
     * @returns
     */
    getPostsByChannelHandle: (channelHandle: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves posts where a user is mentioned by their profile ID.
     *
     * @param profileId The ID of the user's profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    getPostsBeMentioned: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves posts that a user has liked.
     *
     * @param profileId The ID of the user's profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    getPostsLiked: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves posts that are replied by user.
     *
     * @param profileId The ID of the user's profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Post objects.
     */
    getPostsReplies: (profileId: string, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Retrieves friendship status between the current logged user and another profile.
     * @param profileId
     */
    getFriendship: (profileId: string) => Promise<Friendship | null>;

    /**
     * Allows the current logged user to follow another user by specifying their profile ID.
     *
     * @param profileId The ID of the user to follow.
     */
    follow: (profileId: string) => Promise<boolean>;

    /**
     * Allows the current logged user to unfollow another user by specifying their profile ID.
     *
     * @param profileId The ID of the user to unfollow.
     */
    unfollow: (profileId: string) => Promise<boolean>;

    /**
     * Retrieves followers of a user by their profile ID.
     *
     * @param profileId The ID of the user's profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Profile objects.
     */
    getFollowers: (profileId: string, indicator?: PageIndicator, signal?: AbortSignal) => Promise<Pageable<Profile>>;

    /**
     * Retrieves users followed by a user by their profile ID.
     *
     * @param profileId The ID of the user's profile.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Profile objects.
     */
    getFollowings: (profileId: string, indicator?: PageIndicator, signal?: AbortSignal) => Promise<Pageable<Profile>>;

    getMutualFollowers(
        profileId: string,
        indicator?: PageIndicator,
        signal?: AbortSignal,
    ): Promise<Pageable<Profile, PageIndicator>>;

    /**
     * Checks if a user is followed by the current logged user by specifying their profile ID.
     *
     * @param profileId The ID of the user's profile to check.
     * @returns A promise that resolves to a boolean.
     */
    isFollowedByMe?: (profileId: string) => Promise<boolean>;

    /**
     * Checks if a user is following the current logged user by specifying their profile ID.
     *
     * @param profileId The ID of the user's profile to check.
     * @returns A promise that resolves to a boolean.
     */
    isFollowingMe?: (profileId: string) => Promise<boolean>;

    /**
     * Retrieves notifications.
     *
     * @param highSignalFilter Optional filter for high signal notifications. (only lens)
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Notification objects.
     */
    getNotifications: (highSignalFilter?: boolean, indicator?: PageIndicator) => Promise<Pageable<Notification>>;

    /**
     * Retrieves notification settings.
     * @returns A promise that resolves to settings object.
     */
    getNotificationSettings: () => Promise<NotificationSettings>;

    /**
     * Sets notification settings.
     * @param settings
     * @returns
     */
    setNotificationSettings: (settings: NotificationSettings) => Promise<boolean>;

    /**
     * Retrieves suggested user profiles to follow.
     *
     * @param includeFollowingStatus Optional boolean to include following status.
     * @param locale Optional locale to use.
     * @param indicator Optional PageIndicator for pagination.
     * @returns A promise that resolves to a pageable list of Profile objects.
     */
    getSuggestedFollows: (
        includeFollowingStatus?: boolean,
        locale?: Locale,
        indicator?: PageIndicator,
    ) => Promise<Pageable<Profile>>;

    /**
     * Search profiles.
     * @param indicator
     * @returns
     */
    searchProfiles: (q: string, indicator?: PageIndicator) => Promise<Pageable<Profile>>;

    /**
     * Search posts.
     * @param q Search query.
     * @param fullMatch Optional full match flag.
     * @param indicator Optional PageIndicator for pagination.
     * @returns
     */
    searchPosts: (q: string, fullMatch?: boolean, indicator?: PageIndicator) => Promise<Pageable<Post>>;

    /**
     * Search channels.
     * @param indicator
     * @param viewerProfileId is used to provide optimistic membership status override
     * @returns
     */
    searchChannels: (q: string, indicator?: PageIndicator, viewerProfileId?: string) => Promise<Pageable<Channel>>;

    /**
     * Retrieves posts associated with a thread using the root post id.
     * @param postId
     * @param localPost
     */
    getThreadByPostId: (postId: string, localPost?: Post) => Promise<Post[]>;

    /**
     * Retrieve profiles who liked the specified post.
     * @param postId
     * @param indicator
     * @returns
     */
    getLikeReactors: (postId: string, indicator?: PageIndicator) => Promise<Pageable<Profile, PageIndicator>>;

    /**
     * Retrieve profiles who re-posted the specified post.
     * @param postId
     * @param indicator
     * @returns
     */
    getRepostReactors: (postId: string, indicator?: PageIndicator) => Promise<Pageable<Profile, PageIndicator>>;

    /**
     * Retrieve posts that quote on the specified post.
     * @param postId
     * @param indicator
     * @returns
     */
    getPostsQuoteOn: (postId: string, indicator?: PageIndicator) => Promise<Pageable<Post, PageIndicator>>;

    /**
     * Save a post to bookmarks.
     *
     * @param postId
     * @param platform - farcaster only
     * @param profileId - farcaster only
     * @param postType - farcaster only
     */
    bookmark: (
        postId: string,
        platform?: FireflyPlatform,
        profileId?: string,
        postType?: BookmarkType,
    ) => Promise<boolean>;

    /**
     * Remove a post from bookmarks.
     * @param postId
     * @returns
     */
    unbookmark: (postId: string) => Promise<boolean>;

    /**
     * Get bookmarks
     * @param indicator
     * @returns
     */
    getBookmarks: (indicator?: PageIndicator) => Promise<Pageable<Post, PageIndicator>>;

    /**
     * Block a wallet address.
     * @param address
     * @param networkType
     * @returns
     */
    blockWallet?: (address: string, networkType?: NetworkType) => Promise<boolean>;

    /**
     * Unblock a wallet address.
     * @param address
     * @param networkType
     * @returns
     */
    unblockWallet?: (address: string, networkType?: NetworkType) => Promise<boolean>;

    /**
     * Retrieves wallet addresses that the current logged user has blocked.
     * @param indicator
     * @returns
     */
    getBlockedWallets?: (indicator?: PageIndicator) => Promise<Pageable<WalletProfile, PageIndicator>>;

    /**
     * Watch activities related to the specified address.
     * @param address
     * @param networkType default to EVM
     */
    watchWallet?: (address: string, networkType?: NetworkType) => Promise<boolean>;
    /**
     * Unwatch activities related to the specified address.
     * @param address
     * @param networkType default to EVM
     */
    unwatchWallet?: (address: string, networkType?: NetworkType) => Promise<boolean>;

    /**
     * Block a profile.
     * @param profileId
     * @returns
     */
    blockProfile?: (profileId: string) => Promise<boolean>;

    /**
     * Unblock a profile.
     * @param profileId
     * @returns
     */
    unblockProfile?: (profileId: string) => Promise<boolean>;

    /**
     * Mute a profile.
     * @param profileId
     * @returns
     */
    muteProfile?: (profileId: string) => Promise<boolean>;

    /**
     * Unmute a profile.
     * @param profileId
     * @returns
     */
    unmuteProfile?: (profileId: string) => Promise<boolean>;

    /**
     * Retrieves profiles that the current logged user has blocked.
     * @param indicator
     * @returns
     */
    getBlockedProfiles: (indicator?: PageIndicator) => Promise<Pageable<Profile, PageIndicator>>;

    /**
     * Block a channel.
     * @param channelId
     * @returns
     */
    blockChannel?: (channelId: string) => Promise<boolean>;

    /**
     * Unblock a profile.
     * @param profileId
     * @returns
     */
    unblockChannel?: (channelId: string) => Promise<boolean>;

    /**
     * Retrieves channels that the current logged user has blocked.
     * @param indicator
     * @returns
     */
    getBlockedChannels?: (indicator?: PageIndicator) => Promise<Pageable<Channel, PageIndicator>>;

    /**
     * Report spam or inappropriate profile content.
     * @param profileId
     * @returns
     */
    reportProfile?: (profileId: string) => Promise<boolean>;

    /**
     * Report spam or inappropriate post content.
     */
    reportPost?: (post: Post) => Promise<boolean>;

    /**
     * Report spam or inappropriate channel content.
     */
    reportChannel?: (channelId: string) => Promise<boolean>;

    /**
     * Update profile
     */
    updateProfile: (profile: ProfileEditable) => Promise<boolean>;

    /**
     * Get hidden comments
     */
    getHiddenComments: (postId: string, indicator?: PageIndicator) => Promise<Pageable<Post, PageIndicator>>;

    /**
     * Get Profile Badges
     */
    getProfileBadges: (profile: Profile) => Promise<ProfileBadge[]>;

    /**
     * join a channel
     */
    joinChannel: (channel: Channel) => Promise<boolean>;

    /**
     * leave a channel
     */
    leaveChannel: (channel: Channel) => Promise<boolean>;

    /**
     * Get Pinned Post
     */
    getPinnedPost: (profileId: string) => Promise<Post | null>;

    /**
     * Decrypt post
     */
    decryptPost: (post: Post) => Promise<Post | null>;

    /**
     * Create a new account
     */
    createAccount: (profile: ProfileForSignup) => Promise<Account>;
}
