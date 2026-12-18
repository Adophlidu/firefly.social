import type { AnyPost } from '@lens-protocol/client';

import { LENS_PRO_GROUP_ID } from '#/constants/lens.js';
import type {
    MainContentFocus,
    PageSize,
    PostReferenceType,
    PostType,
    PostVisibilityFilter,
    ReferenceRelevancyFilter,
    TimelineEventItemType,
} from '#/providers/lens/lensEnums.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/post.ts#L652-L664
const LENS_ANY_POST_FRAGMENT = String.raw`
    fragment FireflyLensAnyPost on AnyPost {
        ... on Post {
            ...FireflyLensPost
        }
        ... on Repost {
            __typename
            id
            slug
            isDeleted
            timestamp
            app {
                address
                metadata {
                    name
                }
            }
            author {
                ...FireflyLensPostAccount
            }
            repostOf {
                ...FireflyLensPost
            }
        }
    }
`;

// Lens SDK refs:
// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/post.ts#L572-L664
// https://github.com/lens-protocol/lens-sdk/tree/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments
const POST_FRAGMENTS = String.raw`
    fragment FireflyLensPost on Post {
        __typename
        id
        author {
            ...FireflyLensPostAccount
        }
        ...FireflyLensPostFields
        root {
            ...FireflyLensReferencedPost
        }
        quoteOf {
            ...FireflyLensReferencedPost
        }
        commentOn {
            ...FireflyLensReferencedPost
        }
    }

    fragment FireflyLensReferencedPost on Post {
        __typename
        id
        author {
            ...FireflyLensPostAccount
        }
        ...FireflyLensPostFields
    }

    fragment FireflyLensPostFields on Post {
        slug
        isEdited
        isDeleted
        timestamp
        contentUri
        feed {
            address
            group {
                address
                metadata {
                    name
                    description
                    icon
                }
            }
        }
        app {
            address
            metadata {
                name
            }
        }
        metadata {
            ...FireflyLensPostMetadata
        }
        mentions {
            ... on AccountMention {
                __typename
                account
                namespace
                replace {
                    from
                    to
                }
            }
            ... on GroupMention {
                __typename
                group
                replace {
                    from
                    to
                }
            }
        }
        stats {
            bookmarks
            comments
            reposts
            quotes
            collects
            upvotes: reactions(request: { type: UPVOTE })
        }
        operations {
            hasBookmarked
            hasReported
            hasUpvoted: hasReacted(request: { type: UPVOTE })
            canComment {
                __typename
            }
            canQuote {
                __typename
            }
            canRepost {
                __typename
            }
            hasQuoted {
                onChain
            }
            hasReposted {
                onChain
            }
            hasSimpleCollected
        }
        actions {
            ... on SimpleCollectAction {
                __typename
                address
                collectLimit
                endsAt
                followerOnGraph {
                    globalGraph
                    graph
                }
                payToCollect {
                    amount: price {
                        ... on Erc20Amount {
                            value
                            asset {
                                symbol
                                contract {
                                    address
                                    chainId
                                }
                            }
                        }
                        ... on NativeAmount {
                            value
                            asset {
                                symbol
                                contract {
                                    address
                                    chainId
                                }
                            }
                        }
                    }
                    referralShare
                }
            }
            ... on UnknownPostAction {
                __typename
                address
            }
        }
    }

    fragment FireflyLensPostAccount on Account {
        address
        owner
        username(request: { autoResolve: true }) {
            localName
            namespace
            value
        }
        metadata {
            name
            bio
            picture
            attributes {
                key
                value
            }
        }
        operations {
            isFollowedByMe
            isFollowingMe
            isMutedByMe
            isBlockedByMe
            canFollow {
                __typename
                ... on AccountFollowOperationValidationFailed {
                    unsatisfiedRules {
                        __typename
                    }
                }
            }
            canUnfollow {
                __typename
                ... on AccountFollowOperationValidationFailed {
                    unsatisfiedRules {
                        __typename
                    }
                }
            }
        }
        hasSubscribed: isMemberOf(request: { group: $proGroupId })
    }

    fragment FireflyLensPostMetadata on PostMetadata {
        ... on ArticleMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on AudioMetadata {
            __typename
            content
            locale
            tags
            audio {
                ...FireflyLensMediaAudio
            }
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on CheckingInMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on EmbedMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on EventMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on ImageMetadata {
            __typename
            content
            locale
            tags
            image {
                ...FireflyLensMediaImage
            }
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on LinkMetadata {
            __typename
            content
            locale
            tags
            sharingLink
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on LivestreamMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on MintMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on SpaceMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on StoryMetadata {
            __typename
            locale
            tags
            asset {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on TextOnlyMetadata {
            __typename
            content
            locale
            tags
            attributes {
                key
                value
            }
        }
        ... on ThreeDMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on TransactionMetadata {
            __typename
            content
            locale
            tags
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
        ... on UnknownPostMetadata {
            __typename
        }
        ... on VideoMetadata {
            __typename
            content
            locale
            tags
            video {
                ...FireflyLensMediaVideo
            }
            attachments {
                ...FireflyLensAnyMedia
            }
            attributes {
                key
                value
            }
        }
    }

    fragment FireflyLensAnyMedia on AnyMedia {
        ... on MediaAudio {
            ...FireflyLensMediaAudio
        }
        ... on MediaImage {
            ...FireflyLensMediaImage
        }
        ... on MediaVideo {
            ...FireflyLensMediaVideo
        }
    }

    fragment FireflyLensMediaAudio on MediaAudio {
        __typename
        artist
        cover
        item
        type
    }

    fragment FireflyLensMediaImage on MediaImage {
        __typename
        altTag
        item
        type
    }

    fragment FireflyLensMediaVideo on MediaVideo {
        __typename
        cover
        # The default item is a statics.mainnet.lens.dev snapshot for non-Grove URLs, and that host no longer resolves
        item(request: { useOriginal: true })
        type
    }
`;

const POST_FRAGMENT_START = '    fragment FireflyLensPost on Post {';

export const POST_NOTIFICATION_FRAGMENTS = POST_FRAGMENTS.slice(POST_FRAGMENTS.indexOf(POST_FRAGMENT_START));

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/post.ts#L82-L90
const LENS_POST_QUERY = `
    query FireflyLensPost($request: PostRequest!, $proGroupId: String!) {
        value: post(request: $request) {
            ...FireflyLensAnyPost
        }
    }
    ${POST_FRAGMENTS}
    ${LENS_ANY_POST_FRAGMENT}
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/post.ts#L92-L105
const LENS_POSTS_QUERY = `
    query FireflyLensPosts($request: PostsRequest!, $proGroupId: String!) {
        posts(request: $request) {
            items {
                ...FireflyLensAnyPost
            }
            pageInfo {
                next
            }
        }
    }
    ${POST_FRAGMENTS}
    ${LENS_ANY_POST_FRAGMENT}
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/post.ts#L202-L215
const LENS_POST_REFERENCES_QUERY = `
    query FireflyLensPostReferences($request: PostReferencesRequest!, $proGroupId: String!) {
        postReferences(request: $request) {
            items {
                ...FireflyLensAnyPost
            }
            pageInfo {
                next
            }
        }
    }
    ${POST_FRAGMENTS}
    ${LENS_ANY_POST_FRAGMENT}
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/post.ts#L187-L200
const LENS_POST_BOOKMARKS_QUERY = `
    query FireflyLensPostBookmarks($request: PostBookmarksRequest!, $proGroupId: String!) {
        postBookmarks(request: $request) {
            items {
                ...FireflyLensAnyPost
            }
            pageInfo {
                next
            }
        }
    }
    ${POST_FRAGMENTS}
    ${LENS_ANY_POST_FRAGMENT}
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/timeline.ts#L39-L52
const LENS_TIMELINE_QUERY = `
    query FireflyLensTimeline($request: TimelineRequest!, $proGroupId: String!) {
        value: timeline(request: $request) {
            items {
                __typename
                id
                primary {
                    ...FireflyLensPost
                }
                comments {
                    ...FireflyLensPost
                }
                reposts {
                    ... on Repost {
                        __typename
                        id
                        slug
                        isDeleted
                        timestamp
                        app {
                            address
                            metadata {
                                name
                            }
                        }
                        author {
                            ...FireflyLensPostAccount
                        }
                        repostOf {
                            ...FireflyLensPost
                        }
                    }
                }
            }
            pageInfo {
                next
            }
        }
    }
    ${POST_FRAGMENTS}
`;

interface LensPageInfo {
    next: string | null;
}

export interface LensPostPage {
    items: AnyPost[];
    pageInfo: LensPageInfo;
}

export interface LensPostsFilter {
    accountScore?: { atLeast: number } | { lessThan: number };
    apps?: Array<`0x${string}`>;
    authors?: Array<`0x${string}`>;
    collectedBy?: { account: `0x${string}` };
    feeds?: Array<{ feed: `0x${string}` }>;
    metadata?: {
        mainContentFocus?: MainContentFocus[];
        tags?: { all?: string[]; oneOf?: string[] };
    } | null;
    postTypes?: PostType[];
    searchQuery?: string;
}

export interface LensPostsRequest {
    cursor?: string;
    pageSize: PageSize;
    filter: LensPostsFilter;
}

export interface LensPostReferencesRequest {
    cursor?: string;
    pageSize: PageSize;
    referencedPost: string;
    referenceTypes: PostReferenceType[];
    relevancyFilter?: ReferenceRelevancyFilter;
    visibilityFilter?: PostVisibilityFilter;
    authors?: Array<`0x${string}`>;
}

export interface LensPostBookmarksRequest {
    cursor?: string;
    pageSize: PageSize;
}

interface LensTimelineItem {
    __typename: 'TimelineItem';
    id: string;
    primary: Extract<AnyPost, { __typename: 'Post' }>;
    comments: Array<Extract<AnyPost, { __typename: 'Post' }>>;
    reposts: Array<Extract<AnyPost, { __typename: 'Repost' }>>;
}

export interface LensTimelinePage {
    items: LensTimelineItem[];
    pageInfo: LensPageInfo;
}

export function fetchLensPost(
    request: { legacyId: string } | { post: string } | { txHash: string },
    signal?: AbortSignal,
) {
    return queryLensGraphQL<{ value: AnyPost | null }, { request: typeof request; proGroupId: string }>(
        'FireflyLensPost',
        LENS_POST_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    ).then(({ value }) => value);
}

export function fetchLensPosts(request: LensPostsRequest, signal?: AbortSignal, withSession = true) {
    return queryLensGraphQL<{ posts: LensPostPage }, { request: LensPostsRequest; proGroupId: string }>(
        'FireflyLensPosts',
        LENS_POSTS_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
        { withSession },
    ).then(({ posts }) => posts);
}

export function fetchLensPostReferences(request: LensPostReferencesRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { postReferences: LensPostPage },
        { request: LensPostReferencesRequest; proGroupId: string }
    >('FireflyLensPostReferences', LENS_POST_REFERENCES_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ postReferences }) => postReferences,
    );
}

export function fetchLensPostBookmarks(request: LensPostBookmarksRequest, signal?: AbortSignal) {
    return queryLensGraphQL<{ postBookmarks: LensPostPage }, { request: LensPostBookmarksRequest; proGroupId: string }>(
        'FireflyLensPostBookmarks',
        LENS_POST_BOOKMARKS_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    ).then(({ postBookmarks }) => postBookmarks);
}

export interface LensTimelineRequest {
    account: `0x${string}`;
    cursor?: string;
    filter?: {
        eventType?: TimelineEventItemType[];
    };
}

export function fetchLensTimeline(request: LensTimelineRequest, signal?: AbortSignal) {
    return queryLensGraphQL<{ value: LensTimelinePage }, { request: LensTimelineRequest; proGroupId: string }>(
        'FireflyLensTimeline',
        LENS_TIMELINE_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    ).then(({ value }) => value);
}
