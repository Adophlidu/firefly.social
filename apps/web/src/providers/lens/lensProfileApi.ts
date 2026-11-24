import type { Account, AccountRequest, AccountStats, AccountStatsRequest } from '@lens-protocol/client';

import { LENS_PRO_GROUP_ID } from '#/constants/lens.js';
import type {
    AccountsOrderBy,
    FollowersOrderBy,
    ManagedAccountsVisibility,
    PageSize,
} from '#/providers/lens/lensEnums.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';

export const LENS_PROFILE_FRAGMENT = `
    fragment FireflyLensProfile on Account {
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
`;

const LENS_ACCOUNT_QUERY = `
    query FireflyLensAccount($request: AccountRequest!, $proGroupId: String!) {
        account(request: $request) {
            ...FireflyLensProfile
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_ACCOUNTS_BULK_QUERY = `
    query FireflyLensAccountsBulk($request: AccountsBulkRequest!, $proGroupId: String!) {
        accountsBulk(request: $request) {
            ...FireflyLensProfile
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/accounts/account.ts#L40-L48
// fields: https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/account.ts
const LENS_ACCOUNTS_BY_USERNAMES_QUERY = `
    query FireflyLensAccountsByUsernames($request: AccountsBulkRequest!) {
        accountsBulk(request: $request) {
            address
            username {
                localName
                value
            }
            operations {
                isMutedByMe
            }
        }
    }
`;

const LENS_ACCOUNTS_QUERY = `
    query FireflyLensAccounts($request: AccountsRequest!, $proGroupId: String!) {
        accounts(request: $request) {
            items {
                ...FireflyLensProfile
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_FOLLOWERS_QUERY = `
    query FireflyLensFollowers($request: FollowersRequest!, $proGroupId: String!) {
        followers(request: $request) {
            items {
                follower {
                    ...FireflyLensProfile
                }
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_FOLLOWING_QUERY = `
    query FireflyLensFollowing($request: FollowingRequest!, $proGroupId: String!) {
        following(request: $request) {
            items {
                following {
                    ...FireflyLensProfile
                }
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_FOLLOWERS_YOU_KNOW_QUERY = `
    query FireflyLensFollowersYouKnow($request: FollowersYouKnowRequest!, $proGroupId: String!) {
        followersYouKnow(request: $request) {
            items {
                follower {
                    ...FireflyLensProfile
                }
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_ACCOUNT_RECOMMENDATIONS_QUERY = `
    query FireflyLensAccountRecommendations($request: AccountRecommendationsRequest!, $proGroupId: String!) {
        mlAccountRecommendations(request: $request) {
            items {
                ...FireflyLensProfile
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_ACCOUNTS_AVAILABLE_QUERY = `
    query FireflyLensAccountsAvailable($request: AccountsAvailableRequest!, $proGroupId: String!) {
        accountsAvailable(request: $request) {
            items {
                ... on AccountManaged {
                    __typename
                    account {
                        ...FireflyLensProfile
                    }
                }
                ... on AccountOwned {
                    __typename
                    account {
                        ...FireflyLensProfile
                    }
                }
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_ACCOUNT_WITH_STATS_QUERY = `
    query FireflyLensAccountWithStats(
        $accountRequest: AccountRequest!
        $accountStatsRequest: AccountStatsRequest!
        $proGroupId: String!
    ) {
        account(request: $accountRequest) {
            ...FireflyLensProfile
        }
        accountStats(request: $accountStatsRequest) {
            graphFollowStats {
                followers
                following
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

export function fetchLensAccount(request: AccountRequest, signal?: AbortSignal, accessToken?: string) {
    return queryLensGraphQL<{ account: Account | null }, { request: AccountRequest; proGroupId: string }>(
        'FireflyLensAccount',
        LENS_ACCOUNT_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
        accessToken ? { accessToken } : undefined,
    ).then(({ account }) => account);
}

export function fetchLensAccountsBulk(addresses: Array<`0x${string}`>, signal?: AbortSignal) {
    return queryLensGraphQL<
        { accountsBulk: Account[] },
        { request: { addresses: Array<`0x${string}`> }; proGroupId: string }
    >(
        'FireflyLensAccountsBulk',
        LENS_ACCOUNTS_BULK_QUERY,
        { request: { addresses }, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    ).then(({ accountsBulk }) => accountsBulk);
}

interface LensUsernameAccount {
    address: string;
    username: { localName: string; value: string } | null;
    operations: { isMutedByMe: boolean } | null;
}

/** Lens accepts exactly one of `usernames` (global namespace) or `addresses` per request. */
export function fetchLensAccountsByUsernames(
    request: { usernames: Array<{ localName: string }> } | { addresses: string[] },
    signal?: AbortSignal,
    options?: { withSession?: boolean },
) {
    return queryLensGraphQL<{ accountsBulk: LensUsernameAccount[] }, { request: typeof request }>(
        'FireflyLensAccountsByUsernames',
        LENS_ACCOUNTS_BY_USERNAMES_QUERY,
        { request },
        signal,
        options,
    ).then(({ accountsBulk }) => accountsBulk);
}

interface SearchLensAccountsRequest {
    cursor?: string;
    pageSize: PageSize;
    orderBy: AccountsOrderBy;
    filter?: {
        searchBy: {
            localNameQuery: string;
        };
    };
}

interface LensPageInfo {
    next: string | null;
}

interface LensFollowersRequest {
    account: `0x${string}`;
    cursor?: string;
    pageSize: PageSize;
    orderBy?: FollowersOrderBy;
}

interface LensFollowersYouKnowRequest {
    observer: string;
    target: `0x${string}`;
    cursor?: string;
    pageSize: PageSize;
}

interface LensAccountRecommendationsRequest {
    account: `0x${string}`;
    cursor?: string;
    pageSize: PageSize;
}

interface LensAccountsAvailableRequest {
    managedBy: `0x${string}`;
    includeOwned: boolean;
    hiddenFilter: ManagedAccountsVisibility.All;
    pageSize: PageSize;
    cursor?: string;
}

export function fetchLensAccounts(request: SearchLensAccountsRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { accounts: { items: Account[]; pageInfo: { next: string | null } } },
        { request: SearchLensAccountsRequest; proGroupId: string }
    >('FireflyLensAccounts', LENS_ACCOUNTS_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ accounts }) => accounts,
    );
}

export function fetchLensFollowers(request: LensFollowersRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { followers: { items: Array<{ follower: Account }>; pageInfo: LensPageInfo } },
        { request: LensFollowersRequest; proGroupId: string }
    >('FireflyLensFollowers', LENS_FOLLOWERS_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ followers }) => followers,
    );
}

export function fetchLensFollowing(request: LensFollowersRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { following: { items: Array<{ following: Account }>; pageInfo: LensPageInfo } },
        { request: LensFollowersRequest; proGroupId: string }
    >('FireflyLensFollowing', LENS_FOLLOWING_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ following }) => following,
    );
}

export function fetchLensFollowersYouKnow(request: LensFollowersYouKnowRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { followersYouKnow: { items: Array<{ follower: Account }>; pageInfo: LensPageInfo } },
        { request: LensFollowersYouKnowRequest; proGroupId: string }
    >(
        'FireflyLensFollowersYouKnow',
        LENS_FOLLOWERS_YOU_KNOW_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    ).then(({ followersYouKnow }) => followersYouKnow);
}

export function fetchLensAccountRecommendations(request: LensAccountRecommendationsRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { mlAccountRecommendations: { items: Account[]; pageInfo: LensPageInfo } | null },
        { request: LensAccountRecommendationsRequest; proGroupId: string }
    >(
        'FireflyLensAccountRecommendations',
        LENS_ACCOUNT_RECOMMENDATIONS_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    ).then(({ mlAccountRecommendations }) => mlAccountRecommendations);
}

export function fetchLensAccountsAvailable(
    request: LensAccountsAvailableRequest,
    signal?: AbortSignal,
    options?: { withSession?: boolean },
) {
    return queryLensGraphQL<
        {
            accountsAvailable: {
                items: Array<{ __typename: 'AccountManaged' | 'AccountOwned'; account: Account }>;
                pageInfo: LensPageInfo;
            };
        },
        { request: LensAccountsAvailableRequest; proGroupId: string }
    >(
        'FireflyLensAccountsAvailable',
        LENS_ACCOUNTS_AVAILABLE_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
        options,
    ).then(({ accountsAvailable }) => accountsAvailable);
}

export function fetchLensAccountWithStats(
    accountRequest: AccountRequest,
    accountStatsRequest: AccountStatsRequest,
    signal?: AbortSignal,
) {
    return queryLensGraphQL<
        { account: Account | null; accountStats: AccountStats | null },
        {
            accountRequest: AccountRequest;
            accountStatsRequest: AccountStatsRequest;
            proGroupId: string;
        }
    >(
        'FireflyLensAccountWithStats',
        LENS_ACCOUNT_WITH_STATS_QUERY,
        { accountRequest, accountStatsRequest, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    );
}
