import type { Account, Group, GroupStatsResponse } from '@lens-protocol/client';

import { LENS_PRO_GROUP_ID } from '#/constants/lens.js';
import type { GroupsOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import { LENS_PROFILE_FRAGMENT } from '#/providers/lens/lensProfileApi.js';

const LENS_GROUP_FRAGMENT = `
    fragment FireflyLensGroup on Group {
        address
        timestamp
        owner
        membershipApprovalEnabled
        metadata {
            description
            icon
            name
        }
        feed {
            address
            operations {
                canPost {
                    __typename
                }
            }
        }
        operations {
            isMember
            isBanned
            canJoin {
                __typename
                ... on GroupOperationValidationFailed {
                    unsatisfiedRules {
                        required {
                            reason
                        }
                    }
                }
            }
            canLeave {
                __typename
            }
        }
    }
`;

const LENS_GROUP_WITH_STATS_QUERY = `
    query FireflyLensGroupWithStats($groupRequest: GroupRequest!, $groupStatsRequest: GroupStatsRequest!) {
        group(request: $groupRequest) {
            ...FireflyLensGroup
        }
        groupStats(request: $groupStatsRequest) {
            totalMembers
        }
    }
    ${LENS_GROUP_FRAGMENT}
`;

const LENS_GROUP_WITH_OWNER_QUERY = `
    query FireflyLensGroupWithOwner(
        $groupRequest: GroupRequest!
        $groupStatsRequest: GroupStatsRequest!
        $accountRequest: AccountRequest!
        $proGroupId: String!
    ) {
        group(request: $groupRequest) {
            ...FireflyLensGroup
        }
        groupStats(request: $groupStatsRequest) {
            totalMembers
        }
        account(request: $accountRequest) {
            ...FireflyLensProfile
        }
    }
    ${LENS_GROUP_FRAGMENT}
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_GROUPS_QUERY = `
    query FireflyLensGroups($request: GroupsRequest!) {
        groups(request: $request) {
            items {
                ...FireflyLensGroup
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_GROUP_FRAGMENT}
`;

const LENS_GROUP_MEMBERS_QUERY = `
    query FireflyLensGroupMembers($request: GroupMembersRequest!, $proGroupId: String!) {
        groupMembers(request: $request) {
            items {
                account {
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

interface LensGroupsRequest {
    cursor?: string;
    pageSize: PageSize;
    orderBy: GroupsOrderBy;
    filter?: {
        managedBy?: {
            address: `0x${string}`;
            includeOwners: boolean;
        };
        member?: `0x${string}`;
        searchQuery?: string;
    };
}

interface LensGroupMembersRequest {
    cursor?: string;
    pageSize: PageSize;
    group: `0x${string}`;
}

interface LensPageInfo {
    next: string | null;
}

export function fetchLensGroupWithStats(group: `0x${string}`, signal?: AbortSignal) {
    const request = { group };
    return queryLensGraphQL<
        { group: Group | null; groupStats: GroupStatsResponse | null },
        { groupRequest: { group: `0x${string}` }; groupStatsRequest: { group: `0x${string}` } }
    >(
        'FireflyLensGroupWithStats',
        LENS_GROUP_WITH_STATS_QUERY,
        { groupRequest: request, groupStatsRequest: request },
        signal,
    );
}

export function fetchLensGroupWithOwner(group: `0x${string}`, owner: `0x${string}`, signal?: AbortSignal) {
    const groupRequest = { group };
    return queryLensGraphQL<
        { group: Group | null; groupStats: GroupStatsResponse | null; account: Account | null },
        {
            groupRequest: { group: `0x${string}` };
            groupStatsRequest: { group: `0x${string}` };
            accountRequest: { address: `0x${string}` };
            proGroupId: string;
        }
    >(
        'FireflyLensGroupWithOwner',
        LENS_GROUP_WITH_OWNER_QUERY,
        {
            groupRequest,
            groupStatsRequest: groupRequest,
            accountRequest: { address: owner },
            proGroupId: LENS_PRO_GROUP_ID,
        },
        signal,
    );
}

export function fetchLensGroups(request: LensGroupsRequest, signal?: AbortSignal) {
    return queryLensGraphQL<{ groups: { items: Group[]; pageInfo: LensPageInfo } }, { request: LensGroupsRequest }>(
        'FireflyLensGroups',
        LENS_GROUPS_QUERY,
        { request },
        signal,
    ).then(({ groups }) => groups);
}

export function fetchLensGroupMembers(request: LensGroupMembersRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { groupMembers: { items: Array<{ account: Account }>; pageInfo: LensPageInfo } },
        { request: LensGroupMembersRequest; proGroupId: string }
    >('FireflyLensGroupMembers', LENS_GROUP_MEMBERS_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ groupMembers }) => groupMembers,
    );
}
