/**
 * Live KooSocial payloads proxied by Firefly at `/v1/twitter/*`.
 *
 * Firefly wraps every call as `{ code: 0, data }`. `data` is the Koo envelope
 * `{ error, result, cursor? }` — not a bare user/tweet. List endpoints paginate
 * with `cursor.bottom` and return X GraphQL timelines, not `{ users, tweets }`.
 */

export interface KooCursor {
    top?: string;
    bottom?: string;
}

export interface KooEnvelope<T> {
    error: boolean | string;
    result?: T;
    cursor?: KooCursor;
}

export interface KooUrlEntity {
    display_url?: string;
    expanded_url?: string;
    url?: string;
}

export interface KooUserLegacy {
    name?: string;
    screen_name?: string;
    description?: string;
    profile_image_url_https?: string;
    followers_count?: number;
    friends_count?: number;
    protected?: boolean;
    verified?: boolean;
    url?: string;
    location?: string;
    following?: boolean;
    followed_by?: boolean;
    blocking?: boolean;
    muting?: boolean;
    pinned_tweet_ids_str?: string[];
    entities?: {
        url?: { urls?: KooUrlEntity[] };
        description?: { urls?: KooUrlEntity[] };
    };
}

export interface KooUser {
    rest_id: string;
    __typename?: string;
    is_blue_verified?: boolean;
    core?: {
        created_at?: string;
        name?: string;
        screen_name?: string;
    };
    avatar?: {
        image_url?: string;
    };
    privacy?: {
        protected?: boolean;
    };
    location?: {
        location?: string;
    };
    relationship_perspectives?: {
        following?: boolean;
        followed_by?: boolean;
        blocking?: boolean;
        muting?: boolean;
    };
    legacy?: KooUserLegacy;
}

export interface KooMediaVariant {
    content_type: string;
    url: string;
    bitrate?: number;
}

export interface KooUserMention {
    id_str?: string;
    screen_name?: string;
    name?: string;
}

export interface KooMediaEntity {
    type: 'photo' | 'video' | 'animated_gif';
    media_url_https: string;
    url?: string;
    video_info?: {
        variants: KooMediaVariant[];
    };
}

export interface KooLegacyTweet {
    full_text: string;
    created_at: string;
    favorite_count: number;
    reply_count: number;
    retweet_count: number;
    quote_count?: number;
    bookmark_count?: number;
    favorited?: boolean;
    retweeted?: boolean;
    bookmarked?: boolean;
    lang?: string;
    conversation_id_str?: string;
    in_reply_to_status_id_str?: string;
    is_quote_status?: boolean;
    user_id_str?: string;
    entities?: {
        media?: KooMediaEntity[];
        urls?: KooUrlEntity[];
        user_mentions?: KooUserMention[];
    };
    extended_entities?: {
        media?: KooMediaEntity[];
    };
    retweeted_status_result?: KooTweetResultRef;
}

export interface KooTweetResultRef {
    result?: KooTweetResult;
}

export interface KooTweet {
    rest_id: string;
    __typename?: string;
    legacy: KooLegacyTweet;
    core?: {
        user_results?: {
            result?: KooUser;
        };
    };
    views?: {
        count?: string;
    };
    note_tweet?: {
        note_tweet_results?: {
            result?: {
                text?: string;
            };
        };
    };
    quoted_status_result?: KooTweetResultRef;
    retweeted_status_result?: KooTweetResultRef;
}

/** Tweet leaf, or the visibility wrapper X uses for some tweets. */
export type KooTweetResult =
    | KooTweet
    | {
          __typename?: 'TweetWithVisibilityResults';
          tweet?: KooTweet;
      };

export interface KooUserByUsernameResult {
    data?: {
        user?: {
            result?: KooUser;
        };
    };
}

export interface KooUsersByIdsResult {
    data?: {
        users?: Array<{ result?: KooUser }>;
    };
}

export interface KooTweetV2Result {
    tweetResult?: KooTweetResultRef | KooTweetResultRef[];
}

export interface KooTimelineItemContent {
    itemType?: string;
    tweet_results?: KooTweetResultRef;
    user_results?: {
        result?: KooUser;
    };
}

export interface KooTimelineEntryContent {
    entryType?: string;
    cursorType?: string;
    value?: string;
    itemContent?: KooTimelineItemContent;
    items?: Array<{
        item?: {
            itemContent?: KooTimelineItemContent;
        };
    }>;
}

export interface KooTimelineEntry {
    entryId?: string;
    content?: KooTimelineEntryContent;
}

export interface KooTimelineInstruction {
    type?: string;
    entries?: KooTimelineEntry[];
    entry?: KooTimelineEntry;
}

export interface KooTimelineResult {
    timeline?: {
        instructions?: KooTimelineInstruction[];
    };
    /** Comments omit the `timeline` wrapper and put instructions on `result`. */
    instructions?: KooTimelineInstruction[];
}

export interface KooUserPage {
    users: KooUser[];
    nextCursor?: string;
}

export interface KooTweetPage {
    tweets: KooTweet[];
    nextCursor?: string;
}
