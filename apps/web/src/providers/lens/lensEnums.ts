export enum PageSize {
    Ten = 'TEN',
    Fifty = 'FIFTY',
}

export enum AccountsOrderBy {
    Alphabetical = 'ALPHABETICAL',
    AccountScore = 'ACCOUNT_SCORE',
    BestMatch = 'BEST_MATCH',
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
