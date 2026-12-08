import type {
    ActivityStatus,
    ArticlePlatform,
    ArticleType,
    BookmarkType,
    ExploreSwitchType,
    FireflyPlatform,
    Locale,
    MintStatus,
    NetworkType,
    NotificationType as SocialNotificationType,
    PolymarketBetType,
    PredictionPlatform,
    S3ConvertStatus,
    SocialSource,
    SocialSourceInURL,
    Source,
    SourceInURL,
    TipsNotificationType,
    TokenPlatformType,
    WalletSource,
    WatchType,
} from '@dimensiondev/enums';
import type { PenaltyShootout } from '@dimensiondev/polymarket/types';
import type {
    FarcasterProfile,
    FireflyIdentity,
    FireflyProfile,
    LensV3Profile,
    Response,
    TokenAsset,
    VerifiedSource,
    WalletProfile,
    WalletProfileIdentity,
    WalletProfiles,
} from '@dimensiondev/types/firefly';
import type { MediaToken } from '@dimensiondev/workers-s3';
import type { ReactNode } from 'react';
import type { Address, Hex } from 'viem';

import type { SnapshotActivity, SnapshotChoice, SnapshotProposal } from '#/providers/snapshot/type.js';
import type { TwitterSession } from '#/providers/twitter/Session.js';
import type { Article as FormattedArticle } from '#/providers/types/Article.js';
import type { CoinGeckoAsset } from '#/providers/types/CoinGecko.js';
import type { LiteralOrString, PartialWith } from '#/types/utility.js';

export enum EmbedMediaType {
    IMAGE = 'image',
    NFT = 'nft',
    AUDIO = 'audio',
    FONT = 'font',
    VIDEO = 'video',
    TEXT = 'text',
    FRAME = 'frame',
    CAST = 'cast',
    APPLICATION = 'application',
    UNKNOWN = 'unknown',
}

export interface Cast {
    fid: string;
    hash: string;
    text: string;
    channel?: Channel;
    parent_hash?: string;
    parent_fid?: string;
    parent_url?: string;
    embeds: Array<{ url: string }>;
    embed_urls?: Array<{ url: string; type?: EmbedMediaType }>;
    mentions: string[];
    mentions_positions: number[];
    mentions_user: Array<{
        fid: string;
        handle: string;
    }>;
    created_at: string;
    /** example 2024-05-06T10:22:42.152Z */
    deleted_at: string | null;
    likeCount: number;
    recastCount: number;
    quotedCount: number;
    /** numeric string */
    replyCount: string;
    parentCast?: Cast;
    liked: boolean;
    recasted: boolean;
    bookmarked: boolean;
    author?: User;
    recastedBy?: User;
    timestamp?: string;
    rootParentCast?: Cast;
    root_parent_hash?: string;
    threads?: Cast[];
    quotedCast?: Cast;
    sendFrom?: {
        display_name: string;
        name: string;
        bio: string;
        fid: number;
        pfp: string;
    };
}

export interface User {
    pfp: string;
    username: string;
    /** null for Farcaster accounts that never set a display name */
    display_name: string | null;
    bio?: string;
    following: number;
    followers: number;
    addresses: string[];
    solanaAddresses: string[];
    fid: string;
    isFollowing?: boolean;
    /** if followed by the user, no relation to whether you follow the user or not */
    isFollowedBack?: boolean;
    isPowerUser?: boolean;
    isProUser?: boolean;
}

export enum NotificationType {
    CastBeLiked = 1,
    CastBeRecasted = 2,
    CastBeReplied = 3,
    BeFollowed = 4,
    BeMentioned = 5,
    BeQuoted = 7,
}

export interface Notification {
    cast: Cast | null;
    notificationType: NotificationType;
    user: User | null;
    users: User[] | null;
    timestamp: string;
}

export interface ChannelProfile {
    active_status: LiteralOrString<'active'>;
    custody_address: string;
    display_name: string;
    fid: number;
    username: string;
    follower_count: number;
    following_count: number;
    isFollowedBack?: boolean;
    isFollowing?: boolean;
    pfp_url: string;
    power_badge: boolean;
    profile?: {
        bio?: {
            text: string;
            mentioned_profiles: Array<{
                username: string;
                pfp_url: string;
                fid: number;
                object: string;
                display_name: string;
                custody_address: string;
            }>;
            mentioned_channels: Array<{
                id: string;
                image_url: string;
                name: string;
                object: string;
            }>;
        };
    };
    verifications?: string[];
    verified_addresses?: Record<'eth_addresses' | 'sol_addresses', string[]>;
}

export interface Channel {
    id: string;
    image_url: string;
    name: string;
    // e.g., 1689888729
    createdAt?: number;
    created_at?: number;
    description: string;
    follower_count?: number;
    url: string;
    parent_url: string;
    lead?: ChannelProfile;
    hosts?: ChannelProfile[];
}

export interface ChannelProfileBrief {
    addresses: string[];
    bio: string;
    display_name: string;
    fid: number;
    followers: number;
    following: number;
    isFollowedBack: boolean;
    isFollowing: boolean;
    pfp: string;
    username: string;
}

export interface ChannelBrief {
    // e.g., 1710554170
    created_at?: number;
    // Different interfaces have different field names.
    createdAt?: number;
    description: string;
    id: string;
    image_url: string;
    name: string;
    parent_url: string;
    url: string;
    follower_count?: number;
    lead?: ChannelProfileBrief;
    hostFids?: number[];
}

interface MirrorArticleAuthorship {
    contributor: string;
    signingKey: string;
    signature: string;
    signingKeySignature: string;
    signingKeyMessage: string;
    algorithm: {
        name: string;
        hash: string;
    };
}

export interface Article {
    timestamp: string;
    hash: string;
    owner: Address;
    digest: string;
    type: ArticleType;
    platform: ArticlePlatform;
    content: {
        body: string;
        title: string;
    };
    contents: {
        body: string;
        title: string;
    };
    author: string;
    displayInfo: FireflyDisplayInfo;
    /** The viewer's own follow-relationship to this article's author; empty when the viewer follows through none of their linked platforms. */
    followingSources?: FireflyDisplayInfo[];
    authorship:
        | {
              id: string;
              avatar: string;
              userName: string;
              displayName: string;
              info: {
                  ethAddress: string;
              } | null;
          }
        | MirrorArticleAuthorship
        | null;
    related_urls: string[];
    article_id: string;
    cover_img_url: string | null;
    has_bookmarked?: boolean;
    paragraph_raw_data?: {
        slug: string;
        staticHtml: string;
        json: string;
        contributors: string[];
    };
    is_like?: boolean;
    like_count?: number;
    custom_payload: {
        posts: ArticlePostInfo[];
    };
}

export interface FireflySnapshotActivity {
    id: string;
    timestamp: string;
    hash: string;
    owner: Address;
    is_like: boolean;
    like_count: number;
    // only support vote type
    type: 'vote';
    related_urls: string[];
    metadata: {
        proposal_id: string;
        choice: SnapshotChoice;
        proposal_title: string;
        proposal_body: string;
    };
    displayInfo: FireflyDisplayInfo;
    /** The viewer's own follow-relationship to this snapshot's author; empty when the viewer follows through none of their linked platforms. */
    followingSources?: FireflyDisplayInfo[];
    has_bookmarked: boolean;
}

export type DiscoverSnapshotsResponse = Response<{
    cursor: number;
    result: FireflySnapshotActivity[];
}>;

export type FollowingSnapshotActivity = SnapshotActivity & {
    proposal?: SnapshotProposal;
};

interface Relationship {
    id: string;
    address: string;
    snsId: string;
    snsPlatform: string;
}

export type BlockedUsersResponse = Response<{
    page: number;
    nextPage: number;
    blocks: Relationship[];
}>;

export type BlockedChannelsResponse = Response<{
    blocks: Array<{
        channel_id: string;
        channel_url: string;
        create_at: string;
    }>;
    hasMore: boolean;
}>;

export type UserResponse = Response<User>;

export type ReactorsResponse = Response<{
    items: User[];
    nextCursor: string;
}>;

export type CastResponse = Response<Cast>;

export type CastsResponse = Response<{
    casts: Cast[];
    cursor: string;
}>;

export type SearchCastsResponse = Response<
    | Cast[]
    | {
          casts: Cast[];
          currentPage: number;
          pageSize: string;
      }
>;

export type NotificationResponse = Response<{ notifications: Notification[]; cursor: string }>;

type S3ConnectionConfig = MediaToken;

export type UploadMediaTokenResponse = Response<S3ConnectionConfig>;

export type FriendshipResponse = Response<{
    isFollowing: boolean;
    isFollowedBack: boolean;
}>;

export type ThreadResponse = Response<{
    threads: Cast[];
}>;

export type LoginResponse = Response<{
    accessToken: string;
    accountId: string; // uuid
    /** Firefly JWT v3 access token (1h TTL). Use this over accessToken when present. */
    access_token_v3?: string;
    /** Firefly JWT v3 refresh token (7d TTL, rotated on each use). */
    refresh_token_v3?: string;
    /** Session ID for tracking; not used in Authorization headers. */
    session_id?: string;
    farcaster_signer_public_key?: string;
    farcaster_signer_private_key?: string;
    isNew: boolean;
    fid?: number;
    uid?: string;
    avatar?: string;
    displayName?: string;
    telegram_username?: string;
    telegram_user_id?: string;
}>;

export type TelegramLoginBotResponse = Response<{
    url: string;
    tgUrl: string;
}>;

type LensAccountV2Status = 'pending' | 'creating' | 'created' | 'success' | 'failed';

/**
 * Public shape shared by the `lens_account_v2` NestJS endpoints (create/account/updateName).
 * NOT wrapped in the standard Firefly `{ code, data }` envelope.
 */
interface PublicLensAccountV2Response {
    id: string;
    account_id: string;
    wallet: string | null;
    wallet_id: string | null;
    status: LensAccountV2Status;
    username: string | null;
    name: string | null;
    bio: string | null;
    avatar: string | null;
    lens_account: string | null;
    metadata_uri: string | null;
    tx_hash: string | null;
    error_message: string | null;
    created_at: string;
    updated_at: string;
}

/** Raw response of `POST /v2/lens_account/create` — always carries a live Lens session. */
export interface CreateLensAccountV2Response extends PublicLensAccountV2Response {
    lens_access_token: string;
    lens_id_token: string;
    lens_refresh_token: string;
}

/** Raw response of `POST /v2/lens_account/updateName` — no session tokens. */
export interface UpdateLensAccountV2NameResponse extends PublicLensAccountV2Response {}

/**
 * Raw response of `GET /v2/lens_account/account` (an array, at most one record — the
 * caller's own). Tokens are only present when the backend's live credential refresh
 * (re-login with the account's stored Privy wallet) succeeds — absent tokens or an
 * empty array both mean "no usable session right now," not an error.
 */
export interface LensAccountV2StatusResponse extends PublicLensAccountV2Response {
    lens_access_token?: string;
    lens_id_token?: string;
    lens_refresh_token?: string;
}

export type BindResponse = Response<{
    fid: number;
    farcaster_signer_public_key?: string;
    farcaster_signer_private_key?: string;
    account_id: string;
    account_raw_id: number;
    twitters: Array<{
        id: string;
        handle: string;
    }>;
    wallets: Array<{
        _id: number;
        id: string; // the wallet address as id
        createdAt: string;
        connectedAt: string;
        updatedAt: string;
        address: string;
        chain: string;
        ens: unknown;
    }>;
}>;

export type ChannelResponse = Response<{
    channel: ChannelBrief | null;
    blocked: boolean;
}>;

export type DiscoverArticlesResponse = Response<{
    cursor: number;
    result: Article[];
}>;

export type GetArticleDetailResponse = Response<Article[]>;

export type GetFollowingArticlesResponse = Response<{
    cursor: number;
    result: Article[];
}>;

export type CastsOfChannelResponse = Response<{
    casts: Cast[];
    cursor: string;
    channel: Channel;
}>;

export type PostQuotesResponse = Response<{
    quotes: Cast[];
    cursor: string;
}>;

export type SearchChannelsResponse = Response<{
    channels: ChannelBrief[];
    cursor: string;
    size: number;
}>;

export interface WalletRelation {
    address: Address;
    wallet_type: 'evm' | 'solana';
    verifiedSources: VerifiedSource[];
    ens?: string[];
    blockchain: NetworkType;
    is_connected: boolean;
    avatar?: string;
    primary_ens?: string | null;
    baseEth?: WalletProfileIdentity[];
    // For solana
    sns?: WalletProfileIdentity[];
    seekerId?: WalletProfileIdentity[];
}

export type WalletRelationResponse = Response<WalletRelation>;

export interface FireflyFarcasterProfile {
    addresses: Address[];
    followers: number;
    following: number;
    isPowerUser: boolean;
    fid: number;
    username: string;
    display_name: string;
    bio: string;
    pfp: string;
    isFollowing: boolean;
    isFollowedBack: boolean;
    isProUser?: boolean;
}

export type FireflyFarcasterProfileResponse = Response<FireflyFarcasterProfile>;

export interface FireflyTipsProfile extends FireflyProfile {
    address: string;
    networkType: NetworkType;
    avatar?: string;
    ens?: string;
}

export type BookmarkResponse<T> = Response<{
    cursor: number;
    list: Array<{
        account_id: string;
        /** e.g. twitter, lens, farcaster, article */
        platform: string;
        platform_id: string;
        post_id: string;
        post_content?: T;
    }>;
}>;

export type DigestResponse = Response<{
    type: string;
    paragraph?: {
        id: string;
    };
}>;

export type BlockFields = 'twitterId' | 'lensId' | 'fid' | 'address';
export type BlockUserResponse = Response<Relationship[]>;

export type BlockChannelResponse = Response<{
    identifiers: Array<{ channel_id: string; account_id: string }>;
    generatedMaps: Array<{ create_at: string; update_at: string }>;
    raw: Array<{ create_at: string; update_at: string }>;
}>;

export type BlockRelationResponse = Response<
    Array<{
        snsId: string;
        snsPlatform: FireflyPlatform;
        blocked: boolean;
    }>
>;

export type ReportCrossPostResponse = Response<void>;

export type WalletsFollowStatusResponse = Response<
    Array<{
        address: string;
        is_followed: boolean;
    }>
>;

export type EmptyResponse = Response<void>;

export type HexResponse = Response<Hex>;

export enum PostMediaType {
    Text = 'text',
    Image = 'image',
    Video = 'video',
    Audio = 'audio',
    Vote = 'vote',
    Redpacket = 'redpacket',
    Other = 'other',
}
export interface SchedulePostPayload {
    platform: SocialSourceInURL;
    platformUserId: string;
    payload: string;
}

export enum ScheduleTaskStatus {
    Pending = 'pending',
    Failed = 'fail',
    Success = 'success',
}

interface ScheduleRelation {
    content: string;
    error?: string;
    platform: SocialSourceInURL;
    platform_id: string;
    post_id: string | null;
    relation_id: string;
    status: ScheduleTaskStatus;
    task_uuid: string;
    updated_at: string;
    media_type?: PostMediaType[];
}

export interface ScheduleTask {
    task_uuid: string;
    schedule_at: string;
    relation_id: string;
    relation: ScheduleRelation[];
}

export type ScheduleTasksResponse = Response<{
    posts: ScheduleTask[];
    cursor: string | null;
}>;

export type BindWalletResponse = Response<{
    id: string;
    address: Address;
    ens: string;
    is_connected: boolean;
    blockchain: NetworkType;
    signMessage: string;
    signature: string;
}>;

/** `/v3/user/bindWallet` returns the full AuthSummary with the updated wallet list; only the envelope is consumed here. */
export type BindWalletV3Response = Response<{
    account_id: string;
}>;

export type MuteAllResponse = Response<Relationship[]>;

export interface FarcasterSuggestedFollowUser {
    pfp: string;
    /** null for Farcaster accounts that never set a display name */
    display_name: string | null;
    bio: string;
    username: string;
    following: number;
    followers: number;
    addresses: string[];
    fid: number;
    isFollowing: boolean;
    isFollowedBack: boolean;
    solanaAddresses: string[];
}

export interface LensConnection extends LensV3Profile {
    connectedAt?: string;
    ownedBy: string;
    // Lens accounts sourced from `lens-account` cannot be set as primary or disconnected.
    canDisconnect?: boolean;
}

export interface FarcasterConnection {
    fid: number;
    username: string;
    display_name: string;
    bio?: string;
    pfp?: string;
    url?: string;
    banner?: string;
    connectedAddresses: string[];
    id: number;
    source?: string;
    sortIndex?: string;
    isDefault?: boolean;
    connectedAt?: string;
}

export interface GetVerifiedAddressesResponse {
    data: {
        farcaster?: {
            connected: FarcasterConnection[];
            unconnected: FarcasterConnection[];
        };
    };
}

export interface TwitterConnection {
    handle: string;
    connectedAt?: string;
    id: string;
    isDefault?: false;
    name: string;
    platform: 'twitter';
}

interface TwitterConnectionDisconnected {
    address: string;
    isDefault: boolean;
    twitters: TwitterConnection[];
}

export interface BskyConnection {
    connected: boolean;
    id: string;
    isDefault?: boolean;
    name: string;
    platform: 'bsky';
}

export interface WalletConnection {
    address: string;
    avatar: string;
    canReport: boolean;
    ens: string[];
    platform: 'eth' | 'solana';
    provider: string;
    source: WalletSource;
    sources?: WalletProfile['verifiedSources'];
    twitterId: string;
    isDefault?: boolean;
    isConnected?: boolean;
}

export type FireflyWalletConnection = WalletConnection & {
    identities: FireflyIdentity[];
};

interface GoogleConnection {
    connected?: boolean;
    email: string;
    id: string;
    name: string;
    platform: string;
}

type AppleConnection = GoogleConnection;

interface TelegramConnection {
    connected?: boolean;
    handle: string;
    id: string;
    name: string;
    platform: string;
    provider: string;
    source: string;
    sources: VerifiedSource[];
}

interface EmailConnection {
    email: string;
    id: string;
    name: string;
    platform: string;
    connected?: boolean;
}

export interface FireflyConnection {
    account_id: { high: number; low: number };
    id: string;
    name: string;
    platform: string;
    connected?: boolean;
    uid?: string;
    avatar?: string;
    displayName?: string;
}

interface FireflyBaseConnections {
    account: FireflyConnection[];
    farcaster: Record<'connected' | 'unconnected', FarcasterConnection[]>;
    lens: Record<
        'connected' | 'unconnected',
        Array<{
            address: string;
            lens: LensConnection[];
        }>
    >;
    bsky: Record<'connected' | 'unconnected', BskyConnection[]>;
    wallet: Record<
        'connected' | 'unconnected' | 'connectedEVM' | 'connectedSolana' | 'unconnectedSolana' | 'unconnectedEVM',
        WalletConnection[]
    >;
    google: Record<'connected' | 'unconnected', GoogleConnection[]>;
    telegram: Record<'connected' | 'unconnected', TelegramConnection[]>;
    apple: Record<'connected' | 'unconnected', AppleConnection[]>;
    email: Record<'connected' | 'unconnected', EmailConnection[]>;
}

export type AllConnections = FireflyBaseConnections & {
    twitter: Record<'connected' | 'unconnected', TwitterConnection[]>;
};

export type GetAllConnectionsResponse = Response<
    FireflyBaseConnections & {
        twitter: {
            connected: TwitterConnection[];
            unconnected: TwitterConnectionDisconnected[];
        };
    }
>;

export type ConvertM3u8Response = Response<{
    m3u8Url: string;
    jobId: string;
}>;

export type ConvertM3u8StatusResponse = Response<{
    code: boolean;
    jobId: string;
    status: S3ConvertStatus;
}>;

export interface ActivityListItem {
    id: number;
    name: string;
    title: string;
    sub_title: string;
    description: string;
    url: string;
    banner_url: string;
    cover_url: string;
    icon_url: string;
    ext: string;
    start_time: string;
    end_time: string;
    /** When the activity stops being enterable; null falls back to end_time. */
    offline_time: string | null;
    /** Iframe content path for campaign activities; empty string when unset. */
    iframe?: string;
    status: ActivityStatus;
    web_banner_url: string | null;
}

export type ActivityListResponse = Response<{
    list: ActivityListItem[];
    cursor: number;
    size: number;
}>;

enum TwitterUserInfoLabelType {
    BusinessLabel = 'BusinessLabel',
}

enum TwitterUserInfoLabelDisplayType {
    Badge = 'Badge',
}

enum TwitterUserInfoLabelUrlType {
    DeepLink = 'DeepLink',
}

export enum TwitterUserInfoVerifiedType {
    Government = 'Government',
}

interface TwitterUserInfoLabel {
    url: {
        url: string;
        urlType: TwitterUserInfoLabelUrlType;
    };
    badge: {
        url: string;
    };
    description: string;
    userLabelType: TwitterUserInfoLabelType;
    userLabelDisplayType: TwitterUserInfoLabelDisplayType;
}

interface TwitterUserInfoEntities {
    display_url: string;
    expanded_url: string;
    url: string;
    indices: number[];
}

export enum TwitterUserInfoProfileImageShape {
    Square = 'Square',
    Circle = 'Circle',
}

interface TwitterUserInfo {
    __typename: string;
    id: string;
    rest_id: string;
    affiliates_highlighted_label: {
        label?: TwitterUserInfoLabel;
    };
    has_graduated_access: boolean;
    is_blue_verified: boolean;
    profile_image_shape: TwitterUserInfoProfileImageShape;
    legacy: {
        following: boolean;
        can_dm: boolean;
        can_media_tag: boolean;
        created_at: string;
        default_profile: boolean;
        default_profile_image: boolean;
        description: string;
        entities: {
            description: {
                urls: TwitterUserInfoEntities[];
            };
            url: {
                urls: TwitterUserInfoEntities[];
            };
        };
        fast_followers_count: number;
        favourites_count: number;
        followers_count: number;
        friends_count: number;
        has_custom_timelines: boolean;
        is_translator: boolean;
        listed_count: number;
        location: string;
        media_count: number;
        name: string;
        normal_followers_count: number;
        pinned_tweet_ids_str: string[];
        possibly_sensitive: boolean;
        profile_banner_url: string;
        profile_image_url_https: string;
        profile_interstitial_type: string;
        screen_name: string;
        statuses_count: number;
        translator_type: string;
        url: string;
        verified: boolean;
        verified_type?: TwitterUserInfoVerifiedType;
        want_retweets: boolean;
    };
    professional: {
        rest_id: string;
        professional_type: string;
        category: Array<{
            id: number;
            name: string;
            icon_name: string;
        }>;
    };
    tipjar_settings: {
        is_enabled: boolean;
        bitcoin_handle: string;
        ethereum_handle: string;
    };
    smart_blocked_by: boolean;
    smart_blocking: boolean;
    legacy_extended_profile: {
        birthdate: {
            year: number;
            visibility: string;
            year_visibility: string;
        };
    };
    is_profile_translatable: boolean;
    has_hidden_subscriptions_on_profile: boolean;
    verification_info: {
        is_identity_verified: boolean;
        reason: {
            description: {
                text: string;
                entities: Array<{
                    from_index: number;
                    to_index: number;
                    ref: {
                        url: string;
                        url_type: string;
                    };
                }>;
            };
            verified_since_msec: string;
        };
    };
    highlights_info: {
        can_highlight_tweets: boolean;
        highlighted_tweets: string;
    };
    user_seed_tweet_count: number;
    business_account: {};
    creator_subscriptions_count: number;
}

export type TwitterUserInfoResponse = Response<{
    data: {
        user: {
            result: TwitterUserInfo;
        };
    };
}>;

export interface UserV2 {
    id: string;
    name: string;
    username: string;
    created_at?: string;
    protected?: boolean;
    withheld?: {
        country_codes?: string[];
        scope?: 'user';
    };
    location?: string;
    url?: string;
    description?: string;
    verified?: boolean;
    verified_type?: 'none' | 'blue' | 'business' | 'government';
    entities?: {
        url?: {
            urls: unknown[];
        };
        description: {
            urls?: unknown[];
            hashtags?: unknown[];
            cashtags?: unknown[];
            mentions?: unknown[];
        };
    };
    profile_image_url?: string;
    public_metrics?: {
        followers_count?: number;
        following_count?: number;
        tweet_count?: number;
        listed_count?: number;
        like_count?: number;
    };
    pinned_tweet_id?: string;
    connection_status?: string[];
}

export type TwitterUserV2Response = Response<UserV2>;

export type ActivityInfoResponse = Response<{
    id: number;
    name: string;
    title: string;
    sort: number;
    is_offline: number;
    sub_title: string;
    description: string;
    url: string;
    banner_url: string;
    cover_url: string;
    icon_url: string;
    ext: string;
    start_time: string;
    end_time: string;
    /** When the activity stops being enterable; null falls back to end_time. */
    offline_time: string | null;
    /** Iframe content path for campaign activities; empty string when unset. */
    iframe?: string;
    open_graph_url: string;
    status: ActivityStatus;
}>;

export interface BetsActivity {
    asset: string;
    blockNumber: number;
    blockNumberSort: number;
    conditionId: string;
    conditionOutcomePrices: string[];
    conditionOutcomes: string[];
    conditionRawData: {};
    displayInfo: FireflyDisplayInfo;
    endDate: string;
    icon: string;
    image: string;
    outcome: string;
    outcomeIndex: number;
    owner: string;
    price: string;
    proxyWallet: string;
    side: PolymarketBetType;
    size: string;
    slug: string;
    timestamp: number;
    title: string;
    transactionHash: string;
    umaResolutionStatus: 'activated' | 'resolved' | 'created';
    usdcSize: string;
    volume: string;
    wallet: string;
    avgPrice: string;
    position: string;
    hasBookmarked: boolean;
    isLiked: boolean;
    likeCount: number;
    platform: PredictionPlatform;
    parent_title: string;
    is_like: boolean;
    like_count: number;
    has_bookmarked: boolean;
    url: string;
    isMutil?: 0 | 1;
    rawData: PolymarketMarketData;
    topicId: string;
    resolvedResult?: number;
    sportData?: SportActivityData;
    gameData?: SportActivityGameData;
}

export interface SportActivityTeam {
    id?: number;
    name?: string;
    abbreviation?: string;
    logo?: string;
    color?: string;
    record?: string;
}

export interface SportActivityScore {
    score?: number[];
    /** Tennis tie-break points for each side, rendered as score superscripts. */
    memo?: number[];
}

export interface SportActivityData {
    active?: boolean;
    closed?: boolean;
    ended?: boolean;
    live?: boolean;
    isDraw?: boolean;
    drawTeams?: SportActivityTeam[];
    marketTeams?: SportActivityTeam[];
    gameId?: number;
    startTime?: string;
    livestreamInfo?: {
        livestreamUrl?: string;
        inWhiteList?: boolean;
        playerUrl?: string;
    };
    leagueName?: string;
    scoreShow?: SportActivityScore[];
    scoreType?: number;
    periodShow?: string;
    winResult?: number;
    /** Per-kick penalty-shootout results (home/away); overlaid from FIFA match-results. */
    penaltyShootout?: PenaltyShootout;
}

/** A single moneyline market within a game (from gameData.markets). */
interface SportActivityGameMarket {
    id?: string;
    slug?: string;
    conditionId?: string;
    outcomes?: string; // JSON array e.g. '["Yes", "No"]'
    outcomePrices?: string; // JSON array e.g. '["0.695", "0.305"]'
    groupItemTitle?: string;
    groupTypeFF?: number; // 0=home, 1=draw, 2=away
    active?: boolean;
    closed?: boolean;
}

export interface SportActivityGameData extends Omit<
    SportActivityData,
    'livestreamInfo' | 'periodShow' | 'scoreShow' | 'scoreType'
> {
    livestream_info?: {
        livestreamUrl?: string;
        livestream_url?: string;
        inWhiteList?: boolean;
        in_whitelist?: boolean;
        playerUrl?: string;
        player_url?: string;
    };
    livestreamInfo?: SportActivityData['livestreamInfo'];
    period_show?: string;
    periodShow?: string;
    score_show?: SportActivityScore[];
    scoreShow?: SportActivityScore[];
    score_type?: number;
    scoreType?: number;
    markets?: SportActivityGameMarket[];
}

export interface Project {
    eval: number;
    project_id: number;
    one_liner: string;
    logo: string;
    rank: number;
    token_symbol: string;
    project_name: string;
    tags: string[];
    rootdataurl: string;
}

export interface RootdataPeople {
    people_id: number;
    /**
     * Hot Index / Influence Index
     * @example '86'
     */
    score: string;
    /** url */
    head_img: string;
    /** One sentence introduction */
    one_liner: string;
    people_name: string;
    people_detail: {
        /** numeric string */
        heat: string;
        introduce: string;
        head_image: string;
        one_liner: string;
        linkedin: string;
        investment: string[];
        /** numeric string */
        influence: string;
        people_id: number;
        top_followers: number;
        followers: number;
        education_experience: unknown[];
        following: number;
        x: string;
        heat_rank: number;
        people_name: string;
        influence_rank: number;
        people_x_handle: string;
        /** No longer returned by the backend (null since 2026-12). */
        x_id: string | null;
    } | null;
}

export interface SearchableToken {
    /** only search by keyword has platform_type */
    platform_type?: TokenPlatformType;
    api_symbol: string;
    /** coin id or address */
    id: string | null;
    chainId?: number;
    address?: string;
    largeLogo: string;
    market_cap_rank?: number | null;
    market_cap_rank_with_rehypothecated?: number | null;
    name: string;
    symbol: string;
    thumbnail: string;
    fdv?: number;
}

export type SearchTokenResponse = Response<{
    coins: SearchableToken[];
}>;

/** Results from /v2/token/search */
export interface SearchTokenInfo extends Omit<TokenWithMarketData, 'id'> {
    id: string | null;
    platform_type: TokenPlatformType;
    /** coingecko chian id */
    chain: string;
    chain_id: number;
    contract_address: string;
    web_slug: string;
    platforms: {
        [platform: string]: Address;
    };
    platform_info: Array<{
        chain_name: string;
        token_address: Address;
        decimals: number;
        swap: number;
        chain_id: number;
    }>;
}

export type SearchTokenInfosResponse = Response<SearchTokenInfo[]>;

export interface RWAToken {
    id: number;
    chain_index?: string | null;
    chain_id: number;
    token_contract_address: string;
    token_symbol?: string | null;
    token_name?: string | null;
    stock_code?: string | null;
    issuer?: string | null;
    logo_url?: string | null;
    issue_logo_url?: string | null;
    decimal?: string | null;
    price?: string | null;
    price_change_24h?: string | null;
    market_cap?: string | null;
    volume_24h?: string | null;
    token_to_asset_ratio?: string | null;
}

export type SearchRWATokensResponse = Response<{
    list: RWAToken[];
}>;

export interface TrendingToken {
    market_cap_usd: string;
    volume_usd: {
        m5: string;
        m15: string;
        m30: string;
        h1: string;
        h6: string;
        h24: string;
    };
    token_price: string;
    deploy_platform?: string;
    deploy_platform_logo?: string;
    price_change?: {
        m5: string;
        m15: string;
        m30: string;
        h1: string;
        h6: string;
        h24: string;
    };
    token_symbol: string;
    token_name: string;
    token_icon: string;
    token_address: string;
    id: string;
    chain_id: string;
    chain_id_num?: number;
    chain_name: string;
}

export type TrendingTokensResponse = Response<TrendingToken[]>;

interface DexCoinDetail {
    symbol: string;
    name: string;
    decimals: number;
    contract_address: string;
    chain_id: string;
    pool_address: string;
    pool_created_at: string;
    holders: number;
    liquidity: string;
    image: {
        thumb: string;
        small: string;
        large: string;
    };
    links: {
        homepage: string[];
        twitter_handle: string;
        discord_url: string;
        telegram_handle: string;
    };
    market_data: {
        token_price_usd: string;
        price_change_percentage_24h: string;
        market_cap_usd: string;
        fdv_usd: string;
        volume_usd_24h: string;
    };
}

export type DexCoinDetailResponse = Response<DexCoinDetail>;

export type GenerateFarcasterSignatureResponse = Response<{
    sponsorSignature: Hex;
    signedKeyRequestSignature: Hex;
    requestFid: number;
}>;

export enum NotificationPushType {
    All = 'all',
    Follows = 'follows',
    Recasts = 'recasts',
    Likes = 'likes',
    Mention = 'mention',
    Reply = 'reply',
    Lens = 'lens',
    Farcaster = 'farcaster',
    Priority = 'priority',
    OnChainLike = 'like',
    OnChainTips = 'tips',
    OnChainSwap = 'limitday',
    HideSmallPrice = 'tokenprice',
}

export enum NotificationPlatform {
    Priority = 'priority',
    Lens = 'lens',
    All = 'all',
    OnChain = 'onchain',
    Tips = 'tips',
}

export enum NotificationTitle {
    NotificationsMode = 'Notifications mode',
    Farcaster = 'Farcaster',
    Lens = 'Lens',
    OnChain = 'Swaps',
    Tips = 'Tips',
}

export interface NotificationConfig {
    label: ReactNode;
    description: ReactNode;
    platform: NotificationPlatform;
    pushType: NotificationPushType;
    value: boolean;
    children?: NotificationConfig[];
}

export type NotificationConfigsResponse = Response<{
    push_switch: boolean;
    list: Array<{
        title: string;
        list: Array<{
            state: boolean;
            push_type: NotificationPushType;
            title: string;
            description?: string;
            platform: NotificationPlatform;
            disabled: boolean;
            sub_type?: NotificationPushType[];
        }>;
    }>;
}>;

export type NotificationPushSwitchResponse = Response<{
    push_switch: boolean;
    list: Array<{
        title: NotificationTitle;
        device_id?: string;
        list: Array<{
            account_id: string;
            platform: NotificationPlatform;
            push_type: NotificationPushType;
            title: string;
            state: boolean;
        }>;
    }>;
}>;

export interface SetNotificationPushSwitchParams {
    list: Array<{
        device_id?: string;
        token?: string;
        platform: NotificationPlatform;
        push_type: NotificationPushType;
        state: boolean;
    }>;
}

export type ProjectResponse = Response<Project[]>;

export type RootdataPeopleResponse = Response<{ total: number; items: RootdataPeople[] }>;

export type GetBookmarksResponse = Response<{
    list: Array<{
        has_book_marked: boolean;
        platform: string;
        platform_id: string;
        post_id: string;
        post_type: BookmarkType;
    }>;
}>;

export interface MintMetadata {
    mintStatus: MintStatus;
    mintPrice: string;
    platformFee: string;
    txData: {
        gasLimit: string;
        inputData: string;
        to: string;
        value: string;
    };
    mintCount: number;
    perLimitCount: number;
    chainId: number;
    gasStatus: boolean;
    tokenPrice: unknown;
    nativePrice: number;
}

interface FreeMintResult {
    status: boolean;
    hash: string;
    errormessage: string;
    gasStatus: boolean;
}

export type GetCollectStatusResponse = Response<MintMetadata>;

export type CollectArticleResponse = Response<FreeMintResult>;

export interface DetectedAddress {
    /** `unknown` for addresses the backend cannot classify, e.g. Tron addresses matched as Solana */
    type: 'eth' | 'solana' | 'unknown';
    chain: string;
    chain_id: string;
    address_type: 'eoa' | 'soa' | 'contract' | 'unknown';
    contract_type: 'ERC20' | 'ERC721' | 'ERC1155' | 'token' | 'nft' | 'program' | 'unknown';
    /** To detect collection, use v1/nft/detect API instead */
    contract_info?: CoinGeckoAsset;
}

export type DetectAddressResponse = Response<{
    list: DetectedAddress[];
}>;

export interface ParagraphMintMetadata {
    blogId: string;
    noteId: string;
    createdAt: number;
    type: string;
    status: string;
    version: number;
    text: string;
    position: any;
    costEth: string;
    supply: string;
    txHash: string;
    chain: string;
    collectorWallet: string;
}

export type NFTMintingResponse = Response<ParagraphMintMetadata>;

export interface NotificationSettings {
    priority: boolean;
}

export type TakoExternalHostedData = Response<{
    content: string;
}>;

export interface GetTokenOptions {
    coingecko_id?: string | null;
    network?: string;
    chain_id?: number;
    address?: string;
    token_symbol?: string;
    localization?: boolean | 'usd' | string;
    tickers?: boolean | 1;
    market_data?: boolean;
    community_data?: boolean;
    developer_data?: boolean;
    sparkline?: boolean;
}

export interface TokenWithMarketData {
    detail_platforms: unknown;
    id: string;
    image: Record<'small' | 'thumb' | 'large', string>;
    platform_type?: TokenPlatformType;
    links: {
        homepage: string[];
        twitter_handle: string;
    };
    market_data?: {
        fully_diluted_valuation: number;
        high_24h_usd: number;
        low_24h_usd: number;
        market_cap_usd: number;
        price_change_percentage_24h: number | null;
        token_price_usd: number;
        volume_usd_24h: number;
    };
    name: string;
    platforms: unknown;
    support_swap_platform: Array<{
        chainIndex: string;
        decimals: string;
        tokenContractAddress: string;
        tokenLogoUrl: string;
        tokenName: string;
        tokenSymbol: string;
    }>;
    platform_info: Array<{
        chain_name: string;
        token_address: string;
        decimals: number;
        swap: number;
        chain_id: number;
    }>;
    symbol: string;
    web_slug: string;
    chain_id: number;
    contract_address: string;
    market_cap_rank: number | null;
    market_cap_rank_with_rehypothecated?: number | null;
}

export type Bookmarkable<T> = T & {
    /** extends at runtime */
    is_bookmarked: boolean;
};

export type WalletsStatusResponse = Response<
    Array<{
        address: string;
        is_hack: false;
    }>
>;

export type GenerateOTPResponse = Response<string>;

export interface FireflyProfileUpdateParams {
    displayName?: string;
    avatar?: string;
}

export type SwapTradeType = 'buy' | 'sell' | 'swap';

export interface SwapToken {
    logo: string;
    symbol: string;
    amount_usd: string;
    /** ui amount */
    amount_num: string;
    amount_str: string;
    name: string;
    decimal: number;
    price: string;
    history_price?: string | null;
    price_change_24h?: string | null;
    address: string;
}

export interface SwapActivity {
    owner: string;
    chain_id: number;
    tx_status: string;
    is_intent?: boolean;
    intent_status?: number | null;
    error_msg: string;
    hash: string;
    router_address: string;
    dex_name: string;
    dex_logo: string;
    /** timestamp in seconds */
    timestamp: string;
    block_number: string;
    from_token: SwapToken | null;
    to_token: SwapToken | null;
    type?: SwapTradeType | null;
    target_token?: SwapToken | null;
    source: string;
    like_count: number;
    is_like: boolean;
    is_repost: boolean;
    is_cross_chain: boolean;
    repost_count: number;
    to_chain_id?: number;
    to_chain_hash?: string;
    displayInfo?: FireflyDisplayInfo;
}

export interface FireflyDisplayInfo {
    id: string | null;
    handle: string | null;
    name: string | null;
    avatar: string | null;
    type: WatchType | null;
    socialId: string | null;
    walletAddress: Address | null;
}

export type SwapActivityDetail = Response<SwapActivity[]>;

export type SwapActivityTimeline = Response<{
    result: SwapActivity[];
    cursor?: string;
}>;

interface PerpsCoinInfo {
    name: string;
    logo?: string;
    dex?: string;
    dex_full_name?: string;
    szDecimals?: number;
    /** max leverage the market allows (NOT the user's actual leverage) */
    maxLeverage?: number;
    onlyIsolated?: boolean;
    isDelisted?: boolean;
    marginMode?: string;
    marginTableId?: number;
    growthMode?: string;
    lastGrowthModeChangeTime?: string;
    markPx?: string;
    midPx?: string;
    oraclePx?: string;
    funding?: string;
    openInterest?: string;
    prevDayPx?: string;
    dayNtlVlm?: string;
    dayBaseVlm?: string;
    premium?: string;
    impactPxs?: string[];
}

export interface PerpsActivity {
    tx_key: string;
    hash: string;
    owner: string;
    wallet: string;
    coin: string;
    /** Hyperliquid global perp asset index as a decimal string (BTC "0"; HIP-3 100000 + dex * 10000 + index) */
    asset?: string;
    coin_info?: PerpsCoinInfo;
    /** 'long' | 'short' */
    side: string;
    /** raw Hyperliquid direction, e.g. 'Open Long' */
    dir: string;
    /** 'Open' | 'Close' | 'Increased' | 'Reduced' | 'Flip' */
    action: string;
    pos_before: string;
    net_sz: string;
    /** 1 = taker, 0 = maker */
    crossed: number;
    /** absolute filled size */
    total_sz: string;
    avg_px: string;
    /** notional value ≈ total_sz * avg_px */
    notional: string;
    /** user's leverage setting for the trade, e.g. "2.00"; "" when unavailable */
    leverage_setting?: string;
    fee: string;
    closed_pnl: string;
    /** fee currency, "USDC" for perps */
    fee_token?: string;
    /** order ids aggregated into this row, numeric strings in ascending order */
    oids?: string[];
    /** fill (trade) ids aggregated into this row, numeric strings in ascending order */
    tids?: string[];
    fill_count: number;
    order_count: number;
    /** event time, unix seconds */
    event_at: number;
    /** timestamp in seconds (string), same as event_at */
    timestamp: string;
    like_count: number;
    is_like: boolean;
    displayInfo?: FireflyDisplayInfo;
}

export type PerpsActivityDetail = Response<PerpsActivity | null>;

export type PerpsActivityTimeline = Response<{
    result: PerpsActivity[];
    cursor: string | null;
}>;

export type FollowingTraderCountResponse = Response<{ total: number }>;

type Stat = [number, number];

export type TokenPriceStatsResponse = Response<{
    market_caps: Stat[];
    prices: Stat[];
    total_volumes: Stat[];
}>;

export type TransactionsItem = {
    timestamp: number;
    id: string;
} & (
    | {
          source: Source.Swap;
          data: SwapActivity;
      }
    | {
          source: Source.Prediction;
          data: BetsActivity;
      }
    | {
          source: Source.Perps;
          data: PerpsActivity;
      }
);

export type ActivitiesItem = {
    timestamp: number;
    id: string;
} & (
    | {
          source: Source.Article;
          data: FormattedArticle;
      }
    | {
          source: Source.DAOs;
          data: FollowingSnapshotActivity;
      }
);

export interface TruthSocialPost {
    account: {
        id: string;
        handle: string;
        avatar: string;
        display_name: string;
    };
    truth_id: string;
    content: string;
    post_time: string;
    url: string;
    has_reblog?: boolean;
    media_attachments: Array<{
        id: string;
        url: string;
        meta: Record<
            'small' | 'original',
            {
                size: string;
                width: number;
                aspect: number;
                height: number;
            }
        >;
        type: 'image' | 'video';
        blurhash: string;
        text_url: null | string;
        processing: 'complete';
        remote_url: null | string;
        description: null | string;
        preview_url: null | string;
        external_video_id: null | string;
        preview_remote_url: null | string;
    }>;
}

export type TrumpTruthSocialPostsResponse = Response<{
    result: TruthSocialPost[];
    cursor?: string;
}>;

export type TruthSocialPostResponse = Response<TruthSocialPost>;

export interface TokenPriceStatsOptions {
    coingecko_id?: string | null;
    chain_id?: number;
    address?: string;
    days: number | undefined;
}

export type DesktopLinkInfoResponse = Response<{
    link: string;
    session: string;
    expiresAt: string;
}>;

export const enum DesktopLinkInfoStatus {
    Expired = 'expired',
    Pending = 'pending',
    Confirm = 'confirm',
    Cancel = 'cancel',
}

export type DesktopLinkInfoStatusData =
    | {
          status: Exclude<DesktopLinkInfoStatus, DesktopLinkInfoStatus.Confirm>;
      }
    | {
          status: DesktopLinkInfoStatus.Confirm;
          encryptedData: string;
      };

export type DesktopLinkInfoStatusResponse = Response<DesktopLinkInfoStatusData>;

export type MetricsStatusResponse = Response<{
    metricsCount: number;
    remainTryCount: number;
    retryTimes: number;
    hasSetPasscode?: boolean;
}>;

export type MetricsDownloadResponse = Response<{
    remainTryCount: number;
    metrics: Array<{
        identity: string;
        ciphertext: string;
        metaInfo: MetricsMetaInfo;
    }>;
}>;

export type MetricsDownloadMetaInfoResponse = Response<{
    metrics: Array<{
        identity: string;
        metaInfo: MetricsMetaInfo;
    }>;
}>;

export interface MetricsMetaInfo {
    platform: Exclude<SocialSourceInURL, SourceInURL.Bsky> | 'bluesky';
    profileId: string;
    profileHandle: string;
    loginTime: string;
    name: string;
    avatar: string;
}

export interface CommonMetricsData {
    platform: Exclude<SocialSourceInURL, SourceInURL.Bsky> | 'bluesky';
    profile_id: string;
    login_time: string;
}

export type FarcasterMetricsData = CommonMetricsData & {
    signer_private_key: string;
    signer_public_key: string;
    fid: number;
};

export type TwitterMetricsData = CommonMetricsData & {
    client_id: string;
    access_token: string;
    access_token_secret: string;
    consumer_key: string;
    consumer_secret: string;
};

export type LensMetricsData = CommonMetricsData & {
    token: string;
    refresh_token: string;
    identity_token: string;
    address: string;
};

export interface MetricsData {
    ciphertext: string;
    metaInfo: MetricsMetaInfo;
}

export interface MetricsUploadResponseData {
    metrics: Array<
        MetricsData & {
            identity: string;
        }
    >;
}

export type MetricsItemToUpload =
    | {
          source: Exclude<SocialSource, Source.Twitter>;
          metrics: MetricsData;
      }
    | {
          source: Source.Twitter;
          session?: TwitterSession;
          metrics: PartialWith<MetricsData, 'ciphertext'>;
      };

interface PostStateEntry {
    post_id: string;
    state: boolean;
}

export type PostState = Response<PostStateEntry>;

export type PostListState = Response<PostStateEntry[]>;

interface TipsNotificationAccountInfo {
    account_uid: string;
    avatar: string | null;
    createdAt: string;
    createdPlatform: 'maskx';
    deletedAt: string | null;
    displayName: string | null;
    id: string;
    lastLoginAt: string;
    privyUserid: string | null;
    status: 'active';
    updatedAt: string;
    _id: number;
}

export interface TipsNotificationData {
    notification_type: TipsNotificationType;
    tx_hash: string;
    timestamp: string;
    from_account_info?: TipsNotificationAccountInfo;
    to_account_info?: TipsNotificationAccountInfo;
    liker_account_info?: TipsNotificationAccountInfo;
    amount: string;
    token_symbol: string;
    token_icon: string;
    chain_id: number;
    has_liked: boolean;
    has_reposted: boolean;
    token_address: string;
    fromAddress: string;
    toAddress: string;
    tokenPrice: string;
    tokenName: string;
}

export interface TipsNotification {
    source: Source.Firefly;
    type: SocialNotificationType.Tips;
    data: TipsNotificationData;
    timestamp: number;
    notificationId: string;
}

export type TipsNotificationsResponse = Response<{
    data: TipsNotificationData[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}>;

export interface TipsAccountInfo {
    firefly_uid: string;
    firefly_uuid: string;
    firefly_avatar: string;
    firefly_name: string;
}

export interface TipsDetail {
    status: 'success';
    notification_type: TipsNotificationType;
    chain_id: number;
    tx_hash: string;
    height: number;
    timestamp: number;
    from_address: string;
    to_address: string;
    amount: string;
    token_price: string;
    token_symbol: string;
    token_name: string;
    token_icon: string;
    token_address: string;
    token_type: string;
    tips_memos: string;
    has_liked: boolean;
    has_reposted: boolean;
    from_account?: TipsAccountInfo;
    to_account?: TipsAccountInfo;
}

export type TipsDetailResponse = Response<TipsDetail | null>;

export interface TipsLikeStatusData {
    txHash: string;
    chainId: number;
    fromAddress: string;
    isLiked: boolean;
    likeCount?: number;
}

interface PrivyWallet {
    accountId: string;
    userId: string;
    createAt: number;
    wallets: [
        {
            publicAddress: Address;
            chain: NetworkType.Ethereum;
            verified_at: number;
        },
        {
            publicAddress: string;
            chain: NetworkType.Solana;
            verified_at: number;
        },
    ];
}

export type PrivyWalletResponse = Response<PrivyWallet | null>;

/** A Privy linked account from `/v1/privy-api/user`; only the fields read to find the embedded wallets. */
export interface PrivyLinkedAccount {
    type: 'wallet' | (string & {});
    connector_type?: 'embedded' | (string & {});
    chain_type?: 'ethereum' | 'solana' | (string & {});
    address?: string;
}

export type PrivyUserResponse = Response<{ linked_accounts: PrivyLinkedAccount[] } | null>;

export type GetMultiChainTokenListResponse = Response<Response<{ tokenAssets: TokenAsset[] }>>; // double layers from server response

/** `/v1/wallet/portfolio/summary` — only the field the profile Net Worth reads; the full shape lives in apps/wallet. */
/** Account buckets of `/v1/wallet/portfolio/*`; mirrors apps/wallet's types. */
export type PortfolioAccountType = 'total' | 'tokens' | 'predictions' | 'perps';

export const PORTFOLIO_RANGES = ['1D', '1W', '1M', '1Y', 'ALL'] as const;
export type PortfolioRange = (typeof PORTFOLIO_RANGES)[number];

export interface WalletPortfolioPoint {
    timestamp: number;
    value: string;
}

export interface WalletPortfolioAccount {
    usd_value: string;
    /** Current value minus the value 24h ago. */
    pnl_24h: string;
    /** Already ×100: "-0.33" means −0.33%. */
    pnl_24h_percent: string;
}

export interface WalletPortfolioSummaryData {
    is_stale: boolean;
    total_assets: WalletPortfolioAccount;
    tokens: WalletPortfolioAccount;
    predictions: WalletPortfolioAccount;
    perps: WalletPortfolioAccount;
}

export type GetWalletPortfolioSummaryResponse = Response<WalletPortfolioSummaryData>;

export interface WalletPortfolioChartData {
    account_type: PortfolioAccountType;
    range: PortfolioRange;
    /** Already ×100: "5.84" means +5.84%. */
    pnl_percent: string;
    points: WalletPortfolioPoint[];
}

export type GetWalletPortfolioChartResponse = Response<WalletPortfolioChartData>;

export type PostByAnonymousRateLimitsResponse = Response<{
    anon_post_x_blue: boolean;
    can_post: boolean;
    daily_limit: string;
    daily_remaining: number;
    is_blue_x_user: boolean;
    limit_type: null;
    wait_minutes: number;
    wait_seconds: number;
    copyToAnoncast: boolean;
    copyToTwitter: boolean;
}>;

export interface CreateAnonymousPostOptions {
    text: string;
    embeds: string[];
    // cast hash for farcaster, full url for twitter
    quote: string | null;
    // cast hash for farcaster, full url for twitter
    parent: string | null;
    postToTwitter: boolean;
    /**
     * @deprecated
     */
    channel: string | null;
}

export type CreateAnonymousPostResponse = Response<{
    daily_limit: string;
    daily_remaining: number;
    message: string;
    post_id: string;
    success: boolean;
}>;

export type GetAnonymousPostResponse = Response<{
    uuid: string;
    accountId: string;
    accountRawId: string;
    text: string;
    embeds: string[];
    quote: string | null;
    channel: string | null;
    parent: string | null;
    status: 'queued' | 'generating_proof' | 'proof_failed' | 'sent' | 'failed';
    error?: string;
    createdAt: string;
    updatedAt: string;
    cast_hashs: Array<{
        community: string;
        hash: string;
        tweetId?: string;
    }>;
    postToTwitter: boolean;
}>;

export type GetProfilesResponse = Response<FarcasterProfile[]>;

export interface ScheduleNotificationData {
    task_uuid: string;
    display_info: {
        content: string;
        media_type: PostMediaType[];
    };
    posts: Array<{
        account_id: number;
        avatar_url: string;
        credential: string;
        display_info: {
            content: string;
            media_type?: PostMediaType[];
        } | null;
        platform: SocialSourceInURL;
        post_id: string;
        publish_timestamp: string;
        status: ScheduleTaskStatus;
        task_uuid: string;
        uuid: string;
        error?: string;
    }>;
}

export type ScheduleNotificationsResponse = Response<{
    notifications: ScheduleNotificationData[];
    cursor?: string;
}>;

export interface ScheduleNotification {
    source: Source.Firefly;
    type: SocialNotificationType.Schedule;
    data: ScheduleNotificationData;
    timestamp: number;
    notificationId: string;
    status: ScheduleTaskStatus;
}

interface UnifiedNotificationData {
    type: string;
    data: {
        [key: string]: any;
        user?: FireflyNotificationUser;
        /** Present when consecutive likers of the same content were aggregated client-side. */
        users?: FireflyNotificationUser[];
        /**
         * Bets feed record attached server-side on like_bets rows (unique
         * tx-hash match); rendered through formatPolymarketFromFirefly.
         */
        bets?: Record<string, unknown>;
    };
    created_at: string;
}

export interface UnifiedNotification {
    source: Source.Firefly;
    type: SocialNotificationType;
    data: UnifiedNotificationData['data'];
    timestamp: number;
    notificationId: string;
}

/** Firefly account shown in a unified notification (backend NotificationUserDto). */
export interface FireflyNotificationUser {
    _id: number;
    account_id: string;
    display_name: string;
    avatar: string;
}

/**
 * `data` payload for a like on one of the viewer's swap transactions
 * (backend `like` notification). `reaction_id` is the swap tx hash; token
 * details come from the server-attached `swap` feed record when present and
 * are hydrated client-side via getSwapActivityByHash otherwise.
 */
interface LikeSwapNotificationData {
    reaction_id: string;
    /** Absent on the current ingestion shape; the swap record carries it then. */
    chain_id?: number;
    reaction_owner_id?: string;
    user: FireflyNotificationUser;
    /** Present when consecutive likers of the same swap were aggregated client-side. */
    users?: FireflyNotificationUser[];
    /** Swap feed record attached server-side (v2 rows); absent when the lookup fails. */
    swap?: SwapActivity;
    all_platform_info?: Record<string, unknown>;
    created_at: string;
}

/**
 * `data` payload for a quote of one of the viewer's swap transactions
 * (backend `quote` notification). The v1 shape carried the parsed post
 * (`target_id`/`text`/`embeds`); v2 rows carry the raw stored post
 * (`post_body` with the `/tx/:chainId/:hash` link, `post_id`, `to_handle`).
 */
interface SwapQuoteNotificationData {
    target_id?: string;
    /** The quote's post id per platform it was cross-posted to (jsonb map: `twitter`/`farcaster`/`lens`). */
    platform_post_id?: Record<string, string>;
    /** v2 replacement of the map above: the platform post ids as a bounded list. */
    platform_posts?: Array<{ platform: string; post_id: string }>;
    text?: string;
    embeds?: string[];
    embeds_type?: string[];
    post_body?: string;
    post_id?: string;
    to_handle?: string;
    user: FireflyNotificationUser;
    all_platform_info?: Record<string, unknown>;
    created_at: string;
    chain_id?: number;
    /** Swap feed record attached server-side (v2 rows); absent when the lookup fails. */
    swap?: SwapActivity;
}

export interface LikeSwapNotification {
    source: Source.Firefly;
    type: SocialNotificationType.LikeSwap;
    data: LikeSwapNotificationData;
    timestamp: number;
    notificationId: string;
}

export interface SwapQuoteNotification {
    source: Source.Firefly;
    type: SocialNotificationType.Quote;
    data: SwapQuoteNotificationData;
    timestamp: number;
    notificationId: string;
}

/**
 * `data` payload for a `rank_reward` notification (v2 `rank_reward` row): a
 * reward settlement record. `ext` is a JSON-encoded string with the on-chain
 * send details (`sendHash`, `proxyAddress`, `pnl`, ...).
 */
export interface PolymarketRewardNotificationData {
    /** Reward record type, e.g. `polymarket_activity_rank_reward`. */
    record_type?: string;
    /** Deduplication id built from the distribution tx. */
    biz_id?: string;
    amount_usd?: number;
    /** USDC amount with 6 decimals, e.g. `"200000"` = $0.20. */
    amount_raw?: string;
    amount_raw_num?: number;
    ext?: string;
    created_at?: string;
    /** Reward time in seconds. */
    event_time?: number;
    proxy_address?: string;
    flow_direction?: string;
    [key: string]: unknown;
}

export interface PolymarketRewardNotification {
    source: Source.Firefly;
    type: SocialNotificationType.PredictionReward;
    data: PolymarketRewardNotificationData;
    timestamp: number;
    notificationId: string;
}

/**
 * `data` payload for a copy-trade notification (backend `copy` type): someone
 * copied one of the viewer's swap transactions. Token fields describe the
 * copied trade so the swap card renders without a network round-trip.
 */
interface CopyTradeNotificationData {
    /** The copier's transaction hash; absent on the current ingestion shape (use `swap.hash`). */
    hash?: string;
    /** Swap feed record of the copier's transaction, attached server-side (v2 rows). */
    swap?: SwapActivity;
    /** The copied (viewer's) transaction hash. */
    target_hash?: string;
    target_owner_address?: string;
    sender_address?: string;
    user: FireflyNotificationUser;
    all_platform_info?: Record<string, unknown>;
    from_token_address?: string;
    from_token_name?: string;
    from_token_symbol?: string;
    from_token_logo?: string;
    from_token_decimal?: number;
    from_token_amount?: string;
    to_token_address?: string;
    to_token_name?: string;
    to_token_symbol?: string;
    to_token_logo?: string;
    to_token_decimal?: number;
    to_token_amount?: string;
    dex_name?: string;
    dex_logo?: string;
    from_chain_id?: number;
    to_chain_id?: number;
    route_addr?: string;
    is_like?: boolean;
    created_at: string;
    [key: string]: unknown;
}

export interface CopyTradeNotification {
    source: Source.Firefly;
    type: SocialNotificationType.Copy;
    data: CopyTradeNotificationData;
    timestamp: number;
    notificationId: string;
}

/**
 * `data` payload for a perps notification (order filled / take profit / stop
 * loss / liquidation). Field names follow the backend contract; the payload
 * shape is still settling, so every render input is optional.
 */
interface PerpsNotificationData {
    /** Market coin, e.g. `BTC-USDC`. */
    coin?: string;
    symbol?: string;
    side?: string;
    amount?: string;
    size?: string;
    price?: string;
    created_at?: string;
    /** Pre-formatted sentence carrying the order details; shown verbatim. */
    post_body?: string;
    /** In-app destination of the event, e.g. `https://…/perpetuals/NEAR?accountTab=positions`. */
    location_url?: string;
    [key: string]: unknown;
}

export interface PerpsNotification {
    source: Source.Firefly;
    type:
        | SocialNotificationType.PerpsFilled
        | SocialNotificationType.PerpsLiquidated
        | SocialNotificationType.PerpsSl
        | SocialNotificationType.PerpsTp;
    data: PerpsNotificationData;
    timestamp: number;
    notificationId: string;
}

/**
 * A Firefly system message: an `announcement` row, or a v2 row of a type this
 * client does not know, reduced to the text every client can show (MX-19423).
 */
export interface AnnouncementNotification {
    source: Source.Firefly;
    type: SocialNotificationType.Announcement;
    data: {
        /** `announcement` for real announcement rows, `fallback` for rows of an unknown type. */
        variant: 'announcement' | 'fallback';
        title?: string;
        body?: string;
        /** Only http(s) URLs survive formatting. */
        linkUrl?: string;
    };
    timestamp: number;
    notificationId: string;
}

/** A row of `GET /v2/notifications`: payload fields at the top level plus type metadata. */
export interface V2NotificationRow {
    mainType: string;
    subType: string;
    [key: string]: unknown;
}

export type V2NotificationsResponse = Response<{
    notifications: V2NotificationRow[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
}>;

export interface FifaGroupScoreTeam {
    country: string;
    country_code?: string;
    country_key?: string;
    played: number;
    wins: number;
    draws: number;
    losses: number;
    points: number;
    advance_probability?: number;
    advance_probability_percent?: number;
    advance_status?: string;
    advance_market_slug?: string;
    standing_order?: number;
    team_color?: string;
    flag_image?: string;
}

export interface FifaGroupScoreGroup {
    group_letter: string;
    teams: FifaGroupScoreTeam[];
}

export interface FifaGroupScoreListData {
    groups: FifaGroupScoreGroup[];
}

interface FifaBracketTeamDto {
    country_code: string;
    name: string;
    flag_url: string;
    team_color: string;
}
interface FifaBracketMatchDto {
    id: string;
    round_id: 'r32' | 'r16' | 'qf' | 'sf' | 'final' | 'third';
    start_time: string | null;
    status: string;
    teams: [FifaBracketTeamDto | null, FifaBracketTeamDto | null];
    scores: [number | null, number | null] | null;
    /** Per-team win-rate percentages [home, away]; null when unavailable. Shown only for upcoming matches. */
    percentages: [number | null, number | null] | null;
    market_slugs: [string | null, string | null];
    event_slug: string | null;
    feeds_into_match_id: string | null;
}
interface FifaBracketRoundDto {
    id: 'r32' | 'r16' | 'qf' | 'sf' | 'final' | 'third';
    matches: FifaBracketMatchDto[];
}

export interface FifaBracketDataDto {
    rounds: FifaBracketRoundDto[];
    updated_at: string | null;
}

/** Backend `FifaPenaltyKickStatus` — string enum from Sportmonks per-kick data. */
export type FifaPenaltyKickStatus = 'scored' | 'missed' | 'pending';

interface FifaPenaltyKicksData {
    /** Home-side per-kick results, left→right (scored/missed/pending). */
    home: FifaPenaltyKickStatus[];
    /** Away-side per-kick results, same encoding as `home`. */
    away: FifaPenaltyKickStatus[];
}

interface FifaMatchResultTeamData {
    country_code: string;
    name: string;
    flag_url: string;
    team_color: string;
    text_color: string;
}

/**
 * One FIFA World Cup match from `/v1/fifa/match-results` (Sportmonks-backed).
 * `event_slug` joins to the Polymarket event slug. Penalty fields feed the
 * live shootout dots; `scores` updates faster than the Polymarket cache.
 */
export interface FifaMatchResultData {
    fixture_id: number;
    fifa_match_num?: number | null;
    stage: string;
    round?: string | null;
    start_time?: string | null;
    status: string;
    result_info?: string | null;
    event_slug: string | null;
    teams: [FifaMatchResultTeamData, FifaMatchResultTeamData];
    /** Regulation-time score `[home, away]`. */
    scores: [number | null, number | null] | null;
    /** Penalty shootout tally `[home, away]`; `[null, null]` when no shootout. */
    penalty_scores: [number | null, number | null];
    has_penalty_shootout: boolean;
    /** Per-kick detail; populated when `has_penalty_shootout` is true. */
    penalty_kicks: FifaPenaltyKicksData | null;
}

export interface FifaMatchResultsData {
    matches: FifaMatchResultData[];
    updated_at?: string | null;
}

export type GetExploreSwitchConfigResponse = Response<{
    explore_switch: boolean;
    list: Array<{
        title: 'Explore';
        list: Array<{
            account_id: number;
            disabled: boolean;
            explore_type: ExploreSwitchType;
            state: boolean;
            title: string;
        }>;
    }>;
}>;

export interface PolymarketProfileData {
    balance: number;
    buy_count: number;
    cash_balance: number;
    gains: number;
    join1year: string;
    join_time: number;
    losses: number;
    notfill_balance: number;
    notfill_pnl: number;
    pnl: number;
    pnl1m: string;
    pnl100: string;
    pnl_rate: number;
    position_traded: number;
    proxy: string;
    sell_count: number;
    shares: number;
    total_count: number;
    wallet: string;
    win_rate: number;
    win_rate67: string;
    platform_avatar: string;
    platform_name: string;
}

export interface BetPortfolioItem {
    platform: PredictionPlatform;
    wallet: string;
    proxy: string;
    /** url */
    platform_avatar: string;
    platform_name: string;
    pnl: number;
    cash_balance: number;
    balance: number;
    notfill_balance: number;
    volume?: number;
}

export interface WalletProfileInfo {
    walletProfiles: Array<{
        address: string;
        ens?: string[];
        blockchain: string;
        is_connected: boolean;
        verifiedSources: unknown[];
        dataSource: string | null;
        avatar: string;
        primary_ens: string | null;
        isDefault?: boolean;
        connectedAt?: string;
    }>;
    lensProfiles: unknown[];
    lensV2Profiles: unknown[];
    lensProfilesV3: Array<{
        id: string;
        ownedBy: string;
        nameSpace: string;
        localName: string;
        fullHandle: string;
        sortIndex: string;
        isDefault?: boolean;
        connectedAt?: string;
    }>;
    farcasterProfiles: Array<{
        avatar: { url: string; verified: boolean };
        bio: string;
        followerCount: number;
        followingCount: number;
        fid: number;
        username: string;
        display_name: string;
        isPowerUser: boolean;
        isProUser?: boolean;
        raw_data: string;
        signer_address: string;
        addresses: string[];
        solanaAddresses?: string[];
        id: number;
        banner?: string | null;
        sortIndex?: string;
        isDefault?: boolean;
        connectedAt?: string;
    }>;
    twitterProfiles: Array<{
        twitter_id: string;
        handle: string;
        source: string;
        provider: string;
        isDefault?: boolean;
    }>;
    fireflyAccountId: string;
    fireflyAccountIdV2?: string;
    solanaWalletProfiles: Array<{
        address: string;
        blockchain: string;
        is_connected: boolean;
        dataSource: string | null;
        avatar: string;
        verifiedSources: unknown[];
        isDefault?: boolean;
    }>;
    bskyProfiles: Array<{
        did: string;
        handle: string;
        isDefault?: boolean;
    }>;
    baseEthProfiles: unknown[];
    SnsProfiles: unknown[];
    SeekeridProfiles: unknown[];
    manyAccountProfiles: Array<{
        account_id: string;
        uid: string;
        account_uuid: string;
        display_name: string;
    }>;
    account?: {
        displayName: string;
        avatar: string;
        account_uuid: string;
        accountID: string;
        uid: string;
        createdAt: string;
    };
}

export type WalletProfileInfoListResponse = Response<{
    walletAddress: Array<Record<string, WalletProfileInfo>>;
}>;

export interface PolymarketEventSlugListData {
    id?: number;
    slug: string;
    slug_tag?: string;
    label: string;
    icon_day?: string;
    icon_night?: string;
    type?: string;
    sub_slug: PolymarketEventSlugListData[];
}

export interface PolymarketSportsScoreShow {
    score: number[];
    memo?: number[];
}

interface PolymarketSportsPenaltyShootout {
    /** Per-kick results in kick order. 0 = pending, 1 = scored, 2 = missed. */
    home: number[];
    away: number[];
}

export interface PolymarketSportsLivestreamInfo {
    livestream_url?: string;
    player_url?: string;
    in_whitelist?: boolean;
    /** @deprecated Use livestream_url. */
    url?: string;
}

export interface PolymarketSportsEvent extends PolymarketEventListData {
    gameId?: string;
    game_status?: string | number;
    score_show?: PolymarketSportsScoreShow[];
    score_type?: number;
    period_show?: string;
    /** Per-kick penalty-shootout results. */
    penaltyShootout?: PolymarketSportsPenaltyShootout;
    livestream_info?: PolymarketSportsLivestreamInfo | null;
    leagueName?: string;
    leagueId?: string;
    sportId?: string;
    winResult?: number;
    isDraw?: boolean;
    drawTeams?: PolymarketSportsMarketTeam[];
    homeTeamName?: string;
    elapsed?: string;
    period?: string;
}

export interface PolymarketSportsListResponse {
    timezone: string;
    live: PolymarketSportsEvent[];
    today: PolymarketSportsEvent[];
    tomorrow: PolymarketSportsEvent[];
    afterTomorrow: PolymarketSportsEvent[];
    afterThreeDays?: PolymarketSportsEvent[];
    closed: PolymarketSportsEvent[];
}

export interface PolymarketSportsListRequest {
    children_tag_slug?: string;
    children_children_tag_slug?: string;
    children_tag_slug_type?: string;
    children_children_tag_slug_type?: string;
    timezone?: string;
    locale?: Locale;
}

export interface PolymarketSportsMarketTeam {
    id?: string;
    logo?: string;
    name?: string;
    abbreviation?: string;
    alias?: string;
    color?: string;
    record?: string;
}

export interface PolymarketSportsMarketData extends PolymarketMarketData {
    sportsMarketType?: string;
    gameStartTime?: string;
    teams?: PolymarketSportsMarketTeam[];
    /** Draw games: 0 home, 1 draw, 2 away (set by backend). */
    groupTypeFF?: number;
}

export enum PolymarketUmaResolutionStatus {
    Resolved = 'resolved',
    Disputed = 'disputed',
    Settled = 'settled',
    Proposed = 'proposed',
    Requested = 'requested',
}

export interface PolymarketEventListData {
    id: string;
    ticker: string;
    slug: string;
    title: string;
    description: string;
    resolutionSource: string;
    startDate: string;
    creationDate: string;
    endDate: string;
    image: string;
    icon: string;
    active: boolean;
    closed: boolean;
    archived: boolean;
    new: boolean;
    featured: boolean;
    restricted: boolean;
    liquidity: number;
    volume: number;
    openInterest: number;
    createdAt: string;
    updatedAt: string;
    competitive: number;
    volume24hr: number;
    volume1wk: number;
    volume1mo: number;
    volume1yr: number;
    enableOrderBook: boolean;
    liquidityClob: number;
    negRisk: boolean;
    negRiskMarketID: string;
    commentCount: number;
    markets: PolymarketMarketData[];
    tags: PolymarketTagData[];
    cyom: boolean;
    showAllOutcomes: boolean;
    showMarketImages: boolean;
    enableNegRisk: boolean;
    automaticallyActive: boolean;
    gmpChartMode: string;
    negRiskAugmented: boolean;
    featuredOrder: number;
    pendingDeployment: boolean;
    deploying: boolean;
    deployingTimestamp: string;
    requiresTranslation: boolean;
    is_ff_activity: boolean;
    /** Campaign iframe content path (e.g. /dota-iframe) when this market belongs to a Firefly campaign. */
    activity_iframe?: string;
    series?: PolymarketSeriesData[] | null;
    sortBy?: string;
    has_bookmarked?: boolean;
}

export interface PolymarketSeriesData {
    id: string;
    ticker: string;
    slug: string;
    title: string;
    active: boolean;
    archived: boolean;
    closed: boolean;
    commentCount: number;
    createdAt: string;
    featured: boolean;
    icon: string;
    image: string;
    liquidity: number;
    recurrence: string;
    requiresTranslation: boolean;
    restricted: boolean;
    seriesType: string;
    updatedAt: string;
    volume: number;
}

export interface PolymarketMarketData {
    id: string;
    question: string;
    conditionId: string;
    slug: string;
    resolutionSource: string;
    endDate: string;
    liquidity: string;
    startDate: string;
    image: string;
    icon: string;
    description: string;
    outcomes: string;
    outcomePrices: string;
    volume: string;
    active: boolean;
    closed: boolean;
    marketMakerAddress: string;
    createdAt: string;
    updatedAt: string;
    new: boolean;
    featured: boolean;
    submitted_by: string;
    archived: boolean;
    resolvedBy: string;
    restricted: boolean;
    groupItemTitle: string;
    groupItemThreshold: string;
    questionID: string;
    enableOrderBook: boolean;
    orderPriceMinTickSize: number;
    orderMinSize: number;
    volumeNum: number;
    liquidityNum: number;
    endDateIso: string;
    startDateIso: string;
    hasReviewedDates: boolean;
    volume24hr: number;
    volume1wk: number;
    volume1mo: number;
    volume1yr: number;
    clobTokenIds: string;
    /** Protocol v2 position ids; read outcome ids through `getPolymarketOutcomeIds`. */
    positionIds?: string[];
    version?: string;
    umaBond: string;
    umaReward: string;
    volume24hrClob: number;
    volume1wkClob: number;
    volume1moClob: number;
    volume1yrClob: number;
    volumeClob: number;
    liquidityClob: number;
    customLiveness: number;
    acceptingOrders: boolean;
    negRisk: boolean;
    negRiskMarketID: string;
    negRiskRequestID: string;
    ready: boolean;
    funded: boolean;
    acceptingOrdersTimestamp: string;
    cyom: boolean;
    competitive: number;
    pagerDutyNotificationEnabled: boolean;
    approved: boolean;
    clobRewards: PolymarketClobRewardData[];
    rewardsMinSize: number;
    rewardsMaxSpread: number;
    spread: number;
    oneDayPriceChange: number;
    oneHourPriceChange: number;
    oneWeekPriceChange: number;
    lastTradePrice: number;
    bestBid: number;
    bestAsk: number;
    automaticallyActive: boolean;
    clearBookOnStart: boolean;
    seriesColor: string;
    showGmpSeries: boolean;
    showGmpOutcome: boolean;
    manualActivation: boolean;
    negRiskOther: boolean;
    umaResolutionStatuses: string;
    pendingDeployment: boolean;
    deploying: boolean;
    deployingTimestamp: string;
    rfqEnabled: boolean;
    holdingRewardsEnabled: boolean;
    feesEnabled: boolean;
    requiresTranslation: boolean;
    umaResolutionStatus?: PolymarketUmaResolutionStatus;
    events?: PolymarketMarketData[];
}

interface PolymarketClobRewardData {
    id: string;
    conditionId: string;
    assetAddress: string;
    rewardsAmount: number;
    rewardsDailyRate: number;
    startDate: string;
    endDate: string;
}

export interface PolymarketTagData {
    id: string;
    label: string;
    slug: string;
    forceShow: boolean;
    publishedAt?: string;
    updatedBy?: number;
    createdAt: string;
    updatedAt: string;
    forceHide?: boolean;
    requiresTranslation: boolean;
    isCarousel?: boolean;
}

export interface PolymarketPositionV2Data {
    proxyWallet?: string;
    asset?: string;
    conditionId?: string;
    size?: number;
    avgPrice?: number;
    initialValue?: number;
    currentValue?: number;
    cashPnl?: number;
    percentPnl?: number;
    totalBought?: number;
    /** null while the settlement (deal price → realized PnL) is not yet computed by data-api. */
    realizedPnl?: number | null;
    percentRealizedPnl?: number;
    /** null until resolution; a resolved market snaps it to exactly 0 or 1. */
    curPrice?: number | null;
    redeemable?: boolean;
    mergeable?: boolean;
    title?: string;
    slug?: string;
    icon?: string;
    eventId?: string;
    eventSlug?: string;
    outcome?: string;
    outcomeIndex?: number;
    oppositeOutcome?: string;
    oppositeAsset?: string;
    endDate?: string;
    endTime?: string;
    negativeRisk?: boolean;
    timestamp?: number;
    resolvedResult?: string;
    umaResolutionStatus?: string;
    umaResolutionStatuses?: string[];
    topicId?: string;
    isMutil?: number;
}

export type PrivySignMessageResponse = Response<{
    signature: string;
    encoding: string;
}>;

export type RegisterFarcasterResponse = Response<{
    success: boolean;
    message: string;
    status: 'success' | 'account_existed' | 'parameter_error' | 'expired' | 'used' | 'username_taken';
    userInfo?: string;
    fid?: number;
    data?: unknown;
    error?: string[];
}>;

export type ReportLensResponse = Response<{
    ProfileId: string;
    IsSave: boolean;
    UpdateAt?: string;
}>;

export interface FarcasterAccountInfo {
    user_name: string;
    avatar: string;
    signer_publickey: string;
    signer_privatekey: string;
    display_name: string;
    account_id: string;
    bio: string;
    fid: string;
    account_raw_id: string;
}

export type FarcasterAccountInfoResponse = Response<FarcasterAccountInfo[]>;
export type EncryptedAccountInfoResponse = Response<{ data: string }>;

interface FarcasterBufferData {
    type: 'Buffer';
    data: number[];
}

export interface FarcasterHubMessage {
    data: {
        type: number;
        fid: number;
        timestamp: number;
        network: number;
        verificationRemoveBody?: {
            address: FarcasterBufferData;
            protocol: number;
        };
    };
    hash: FarcasterBufferData;
    hashScheme: number;
    signature: FarcasterBufferData;
    signatureScheme: number;
    signer: FarcasterBufferData;
    dataBytes: FarcasterBufferData;
}

export type CheckBatchCustodyWalletResponse = Response<{ [key: string]: boolean }>;
export type GetMnemonicPhraseByFidResponse = Response<{ data: string }>;
/** `data` is the AES-encrypted login payload. */
export type FarcasterRecoveryPhraseLoginResponse = Response<string>;

export interface BetsPosition {
    wallet: string;
    conditionId: string;
    tokenId: string;
    topicId: number;
    is_mutil: 0 | 1; // 1 means multi-event, 0 means single-event
    vote_status: string;
    parent_title: string;
    title: string;
    image: string;
    shares: number;
    notfill_pnl: number;
    pnl_rate: number;
    avg_price: number;
    cur_price: number;
    closed_time: number;
    offset: 0 | 1; // 0-left 1-right
    marketSlug: string;
}

export interface OpinionMarketDetail {
    title: string;
    titleShort: string;
    topicId: number;
    totalPrice: string;
    volume: string;
    volume7d: string;
    volume24h: string;
    /**
     * 4-resolved, 3-resolving, 2-activated, else-created
     */
    status: number;
    thumbnailUrl: string;
    cutoffTime: number;
    yesLabel: string;
    yesMarketPrice: string;
    yesPos: string;
    yesRemainToken: string;
    noLabel: string;
    noMarketPrice: string;
    noPos: string;
    noRemainToken: string;
    conditionId: string;
    rules: string;
    questionId: string;
    resultPos: string;
    createTime: number; // timestamp in seconds
    childList?: Array<Omit<OpinionMarketDetail, 'childList'>>;
}

export interface OpinionHolder {
    avatar: string;
    profit: string;
    proxy: string;
    sharesAmount: string;
    userName: string;
    walletAddress: string;
    profile: WalletProfiles | null;
}

export interface OpinionPriceHistory {
    question_id: string;
    symbols: Array<{
        symbol_type: number;
        data: Array<{
            amount: string;
            close: string;
            count: number;
            high: string;
            id: number;
            low: string;
            open: string;
            vol: string;
        }>;
    }>;
}

export interface PolymarketLastPriceData {
    price: string;
    side: string;
    token_id: string;
}

export enum DesktopSyncChannelStatus {
    Pending = 'pending',
    Scanned = 'scanned',
    Confirmed = 'confirmed',
    DataReady = 'dataReady',
    Cancel = 'cancel',
    Expired = 'expired',
}

export type SyncChannelStatusResponse = Response<{
    status: DesktopSyncChannelStatus;
}>;

export interface PolymarketOpenOrderDetail {
    id: string;
    status: 'LIVE' | 'MATCHED' | 'DELAYED' | 'UNMATCHED' | 'CANCELED' | string;
    owner: string;
    maker_address: string;
    market: string;
    asset_id: string;
    side: 'BUY' | 'SELL' | string;
    title: string;
    icon: string;
    outcome_index: number;
    original_size: string;
    size_matched: string;
    price: string;
    outcome: string;
    expiration: string;
    order_type: 'GTC' | 'FOK' | string;
    associate_trades: string[];
    created_at: number;
    /** Unix seconds expiration, enriched by the backend for DAY_ET orders. */
    expires_at?: number;
    expires_at_et?: string;
    /** DAY_ET timezone, e.g. "America/New_York". */
    timezone?: string;
}

/** Post Article API types */
export interface PostArticlePayload {
    content_title: string;
    content_body: string;
    platform_uid: string;
}

export interface PostArticleResult {
    articleId: string;
}

export type PostArticleResponse = Response<PostArticleResult>;

/** Update Article API types */
export interface ArticlePostInfo {
    platform: string;
    postId: string;
}

export interface UpdateArticlePayload {
    articleId: string;
    custom_payload: {
        posts?: ArticlePostInfo[];
    };
}

export interface UpdateArticleResult {
    articleId: string;
    custom_payload: Record<string, unknown>;
}

export type UpdateArticleResponse = Response<UpdateArticleResult>;
