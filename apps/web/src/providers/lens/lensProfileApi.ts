import type { Account, AccountRequest, AccountStats, AccountStatsRequest } from '@lens-protocol/client';

import { LENS_PRO_GROUP_ID } from '#/constants/lens.js';
import type { AccountsOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';

export const LENS_PROFILE_FRAGMENT = `
    fragment FireflyLensProfile on Account {
        address
        owner
        username(request: { autoResolve: true }) {
            localName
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

export function fetchLensAccount(request: AccountRequest, signal?: AbortSignal) {
    return queryLensGraphQL<{ account: Account | null }, { request: AccountRequest; proGroupId: string }>(
        'FireflyLensAccount',
        LENS_ACCOUNT_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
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

interface SearchLensAccountsRequest {
    cursor?: string;
    pageSize: PageSize;
    orderBy: AccountsOrderBy;
    filter: {
        searchBy: {
            localNameQuery: string;
        };
    };
}

export function fetchLensAccounts(request: SearchLensAccountsRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { accounts: { items: Account[]; pageInfo: { next: string | null } } },
        { request: SearchLensAccountsRequest; proGroupId: string }
    >('FireflyLensAccounts', LENS_ACCOUNTS_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ accounts }) => accounts,
    );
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
