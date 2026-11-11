export enum PageSize {
    Ten = 'TEN',
    Fifty = 'FIFTY',
}

export enum AccountsOrderBy {
    Alphabetical = 'ALPHABETICAL',
    AccountScore = 'ACCOUNT_SCORE',
    BestMatch = 'BEST_MATCH',
}

export enum FollowersOrderBy {
    Desc = 'DESC',
    Asc = 'ASC',
    AccountScore = 'ACCOUNT_SCORE',
}

export enum GroupsOrderBy {
    LatestFirst = 'LATEST_FIRST',
    OldestFirst = 'OLDEST_FIRST',
    Alphabetical = 'ALPHABETICAL',
}

export enum ManagedAccountsVisibility {
    NoneHidden = 'NONE_HIDDEN',
    HiddenOnly = 'HIDDEN_ONLY',
    All = 'ALL',
}

export enum MainContentFocus {
    Article = 'ARTICLE',
    Audio = 'AUDIO',
    CheckingIn = 'CHECKING_IN',
    Embed = 'EMBED',
    Event = 'EVENT',
    Image = 'IMAGE',
    Link = 'LINK',
    Livestream = 'LIVESTREAM',
    Mint = 'MINT',
    ShortVideo = 'SHORT_VIDEO',
    Space = 'SPACE',
    Story = 'STORY',
    TextOnly = 'TEXT_ONLY',
    ThreeD = 'THREE_D',
    Transaction = 'TRANSACTION',
    Video = 'VIDEO',
}

export enum PostReferenceType {
    CommentOn = 'COMMENT_ON',
    RepostOf = 'REPOST_OF',
    QuoteOf = 'QUOTE_OF',
}

export enum PostReactionType {
    Upvote = 'UPVOTE',
    Downvote = 'DOWNVOTE',
}

export enum PostType {
    Root = 'ROOT',
    Comment = 'COMMENT',
    Repost = 'REPOST',
    Quote = 'QUOTE',
}

export enum PostVisibilityFilter {
    All = 'ALL',
    Hidden = 'HIDDEN',
    Visible = 'VISIBLE',
}

export enum ReferenceRelevancyFilter {
    All = 'ALL',
    Relevant = 'RELEVANT',
    NotRelevant = 'NOT_RELEVANT',
}

export enum TimelineEventItemType {
    Post = 'POST',
    Comment = 'COMMENT',
    Repost = 'REPOST',
    Quote = 'QUOTE',
}

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/enums.ts
export enum GroupRuleUnsatisfiedReason {
    TokenGatedAccountJoiningNotATokenHolder = 'TOKEN_GATED_ACCOUNT_JOINING_NOT_A_TOKEN_HOLDER',
    TokenGatedAccountRemovalStillTokenHolder = 'TOKEN_GATED_ACCOUNT_REMOVAL_STILL_TOKEN_HOLDER',
    SimplePaymentNotEnoughBalance = 'SIMPLE_PAYMENT_NOT_ENOUGH_BALANCE',
    MembershipApprovalRequired = 'MEMBERSHIP_APPROVAL_REQUIRED',
}

export enum PostRuleUnsatisfiedReason {
    PostNotAFollower = 'POST_NOT_A_FOLLOWER',
    FeedGroupGatedNotAMember = 'FEED_GROUP_GATED_NOT_A_MEMBER',
    FeedTokenGatedNotATokenHolder = 'FEED_TOKEN_GATED_NOT_A_TOKEN_HOLDER',
    FeedAccountBlocked = 'FEED_ACCOUNT_BLOCKED',
    FeedSimplePaymentNotEnoughBalance = 'FEED_SIMPLE_PAYMENT_NOT_ENOUGH_BALANCE',
}

export enum MediaAudioType {
    AudioWav = 'AUDIO_WAV',
    AudioVndWave = 'AUDIO_VND_WAVE',
    AudioMpeg = 'AUDIO_MPEG',
    AudioOgg = 'AUDIO_OGG',
    AudioMp4 = 'AUDIO_MP_4',
    AudioAac = 'AUDIO_AAC',
    AudioWebm = 'AUDIO_WEBM',
    AudioFlac = 'AUDIO_FLAC',
}

export enum MediaImageType {
    Bmp = 'BMP',
    Gif = 'GIF',
    Heic = 'HEIC',
    Jpeg = 'JPEG',
    Png = 'PNG',
    SvgXml = 'SVG_XML',
    Tiff = 'TIFF',
    Webp = 'WEBP',
    XMsBmp = 'X_MS_BMP',
}

export enum MediaVideoType {
    ModelGltfJson = 'MODEL_GLTF_JSON',
    ModelGltfBinary = 'MODEL_GLTF_BINARY',
    VideoXm4v = 'VIDEO_XM_4V',
    VideoMov = 'VIDEO_MOV',
    VideoMp4 = 'VIDEO_MP_4',
    VideoMpeg = 'VIDEO_MPEG',
    VideoOgg = 'VIDEO_OGG',
    VideoOgv = 'VIDEO_OGV',
    VideoQuicktime = 'VIDEO_QUICKTIME',
    VideoWebm = 'VIDEO_WEBM',
}
