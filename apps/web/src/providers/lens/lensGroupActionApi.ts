import type { TxHash } from '@lens-protocol/client';

import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import {
    completeLensTransaction,
    LENS_TRANSACTION_RESULT_FIELDS,
    type LensTransactionOperation,
} from '#/providers/lens/lensTransactionApi.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/group.ts#L133-L141
const LENS_JOIN_GROUP_MUTATION = `
    mutation FireflyLensJoinGroup($request: JoinGroupRequest!) {
        value: joinGroup(request: $request) {
            __typename
            ... on JoinGroupResponse {
                hash
            }
            ... on GroupOperationValidationFailed {
                reason
            }
${LENS_TRANSACTION_RESULT_FIELDS}
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/group.ts#L179-L187
const LENS_LEAVE_GROUP_MUTATION = `
    mutation FireflyLensLeaveGroup($request: LeaveGroupRequest!) {
        value: leaveGroup(request: $request) {
            __typename
            ... on LeaveGroupResponse {
                hash
            }
${LENS_TRANSACTION_RESULT_FIELDS}
            ... on GroupOperationValidationFailed {
                reason
            }
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/group.ts#L494-L502
const LENS_REQUEST_GROUP_MEMBERSHIP_MUTATION = `
    mutation FireflyLensRequestGroupMembership($request: RequestGroupMembershipRequest!) {
        value: requestGroupMembership(request: $request) {
            __typename
            ... on RequestGroupMembershipResponse {
                hash
            }
${LENS_TRANSACTION_RESULT_FIELDS}
        }
    }
`;

interface LensGroupResponse {
    __typename: 'JoinGroupResponse' | 'LeaveGroupResponse' | 'RequestGroupMembershipResponse';
    hash: TxHash;
}

type LensGroupOperationResult = LensGroupResponse | LensTransactionOperation;

interface LensGroupRequest {
    group: `0x${string}`;
}

async function completeLensGroupOperation(result: LensGroupOperationResult, signal?: AbortSignal) {
    await completeLensTransaction(result, signal);
}

async function executeLensGroupMutation(
    operationName: string,
    mutation: string,
    request: LensGroupRequest,
    signal?: AbortSignal,
) {
    const { value } = await queryLensGraphQL<{ value: LensGroupOperationResult | null }, { request: LensGroupRequest }>(
        operationName,
        mutation,
        { request },
        signal,
    );
    if (!value) throw new Error(`Lens ${operationName} returned no operation result`);
    await completeLensGroupOperation(value, signal);
}

export function joinLensGroupDirect(group: `0x${string}`, signal?: AbortSignal) {
    return executeLensGroupMutation('FireflyLensJoinGroup', LENS_JOIN_GROUP_MUTATION, { group }, signal);
}

export function leaveLensGroupDirect(group: `0x${string}`, signal?: AbortSignal) {
    return executeLensGroupMutation('FireflyLensLeaveGroup', LENS_LEAVE_GROUP_MUTATION, { group }, signal);
}

export function requestLensGroupMembershipDirect(group: `0x${string}`, signal?: AbortSignal) {
    return executeLensGroupMutation(
        'FireflyLensRequestGroupMembership',
        LENS_REQUEST_GROUP_MEMBERSHIP_MUTATION,
        { group },
        signal,
    );
}
