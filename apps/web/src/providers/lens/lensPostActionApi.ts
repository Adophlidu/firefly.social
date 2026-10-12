import { SessionType } from '@dimensiondev/enums';
import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import type { LensPostRules } from '#/providers/lens/formatLensPostRules.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import {
    completeLensTransaction,
    LENS_TRANSACTION_RESULT_FIELDS,
    type LensTransactionOperation,
} from '#/providers/lens/lensTransactionApi.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/actions.ts#L171-L179
const LENS_EXECUTE_POST_ACTION_MUTATION = `
    mutation FireflyLensExecutePostAction($request: ExecutePostActionRequest!) {
        value: executePostAction(request: $request) {
            __typename
            ... on ExecutePostActionResponse {
                hash
            }
${LENS_TRANSACTION_RESULT_FIELDS}
        }
    }
`;

const LENS_POST_MUTATION = `
    mutation FireflyLensCreatePost($request: CreatePostRequest!) {
        value: post(request: $request) {
            __typename
            ... on PostResponse {
                hash
            }
            ... on PostOperationValidationFailed {
                reason
            }
            ... on SponsoredTransactionRequest {
                reason
            }
            ... on SelfFundedTransactionRequest {
                reason
            }
            ... on TransactionWillFail {
                reason
            }
        }
    }
`;

const LENS_REPOST_MUTATION = `
    mutation FireflyLensCreateRepost($request: CreateRepostRequest!) {
        value: repost(request: $request) {
            __typename
            ... on PostResponse {
                hash
            }
            ... on PostOperationValidationFailed {
                reason
            }
            ... on SponsoredTransactionRequest {
                reason
            }
            ... on SelfFundedTransactionRequest {
                reason
            }
            ... on TransactionWillFail {
                reason
            }
        }
    }
`;

const LENS_DELETE_POST_MUTATION = `
    mutation FireflyLensDeletePost($request: DeletePostRequest!) {
        value: deletePost(request: $request) {
            __typename
            ... on DeletePostResponse {
                hash
            }
            ... on SponsoredTransactionRequest {
                reason
            }
            ... on SelfFundedTransactionRequest {
                reason
            }
            ... on TransactionWillFail {
                reason
            }
        }
    }
`;

const LENS_REPORT_POST_MUTATION = `
    mutation FireflyLensReportPost($request: ReportPostRequest!) {
        value: reportPost(request: $request)
    }
`;

const LENS_POST_BY_TRANSACTION_QUERY = `
    query FireflyLensPostByTransaction($request: PostRequest!) {
        value: post(request: $request) {
            __typename
            ... on Post {
                id
            }
            ... on Repost {
                id
            }
        }
    }
`;

const LENS_REPOST_REFERENCES_QUERY = `
    query FireflyLensRepostReferences($request: PostReferencesRequest!) {
        value: postReferences(request: $request) {
            items {
                __typename
                ... on Repost {
                    id
                    author {
                        address
                    }
                }
            }
        }
    }
`;

interface LensPostResult {
    __typename: string;
    hash?: string;
    reason?: string;
}

interface LensPostReference {
    __typename: string;
    id?: string;
    author?: {
        address: string;
    };
}

interface CreateLensPostRequest {
    contentUri: string;
    feed?: string;
    rules?: LensPostRules;
    commentOn?: { post: string };
    quoteOf?: { post: string };
}

interface ReportLensPostRequest {
    post: string;
    reason: 'SCAM';
}

interface ExecutePostActionRequest {
    post: string;
    action: { simpleCollect: { selected: true } };
}

function getLensOperationHash(result: LensPostResult, successType: string) {
    if (result.__typename === successType && result.hash) return result.hash;
    throw new Error(result.reason || `Lens ${result.__typename} operation failed`);
}

async function fetchLensPostIdByTransaction(txHash: string, signal?: AbortSignal) {
    const { value } = await queryLensGraphQL<{ value: { id: string } | null }, { request: { txHash: string } }>(
        'FireflyLensPostByTransaction',
        LENS_POST_BY_TRANSACTION_QUERY,
        { request: { txHash } },
        signal,
    );
    if (!value) throw new InvalidResultError();
    return value.id;
}

async function resolveLensPostId(postId: string, signal?: AbortSignal) {
    if (!/^0x[a-f\d]{64}$/i.test(postId)) return postId;
    return fetchLensPostIdByTransaction(postId, signal);
}

async function createLensPostFromRequest(request: CreateLensPostRequest, signal?: AbortSignal) {
    const { value } = await queryLensGraphQL<{ value: LensPostResult }, { request: CreateLensPostRequest }>(
        'FireflyLensCreatePost',
        LENS_POST_MUTATION,
        { request },
        signal,
    );
    const txHash = getLensOperationHash(value, 'PostResponse');
    return { postId: await retry(() => fetchLensPostIdByTransaction(txHash, signal), { signal }) };
}

export function publishLensPostDirect(contentUri: string, rules?: LensPostRules, feed?: string, signal?: AbortSignal) {
    return createLensPostFromRequest(
        {
            contentUri,
            ...(feed ? { feed } : {}),
            ...(rules ? { rules } : {}),
        },
        signal,
    );
}

export async function actLensPostDirect(postId: string, signal?: AbortSignal) {
    const { value } = await queryLensGraphQL<
        { value: LensTransactionOperation | null },
        { request: ExecutePostActionRequest }
    >(
        'FireflyLensExecutePostAction',
        LENS_EXECUTE_POST_ACTION_MUTATION,
        { request: { post: postId, action: { simpleCollect: { selected: true } } } },
        signal,
    );
    if (!value) throw new Error('Lens execute post action returned no operation result');
    await completeLensTransaction(value, signal);
}

export async function commentLensPostDirect(postId: string, contentUri: string, feed?: string, signal?: AbortSignal) {
    return createLensPostFromRequest(
        {
            contentUri,
            commentOn: { post: await resolveLensPostId(postId, signal) },
            ...(feed ? { feed } : {}),
        },
        signal,
    );
}

export async function quoteLensPostDirect(
    postId: string,
    contentUri: string,
    rules?: LensPostRules,
    feed?: string,
    signal?: AbortSignal,
) {
    return createLensPostFromRequest(
        {
            contentUri,
            quoteOf: { post: await resolveLensPostId(postId, signal) },
            ...(feed ? { feed } : {}),
            ...(rules ? { rules } : {}),
        },
        signal,
    );
}

export async function repostLensPostDirect(postId: string, signal?: AbortSignal) {
    const resolvedPostId = await resolveLensPostId(postId, signal);
    const { value } = await queryLensGraphQL<{ value: LensPostResult }, { request: { post: string } }>(
        'FireflyLensCreateRepost',
        LENS_REPOST_MUTATION,
        { request: { post: resolvedPostId } },
        signal,
    );
    const txHash = getLensOperationHash(value, 'PostResponse');
    return retry(() => fetchLensPostIdByTransaction(txHash, signal), { signal });
}

export async function deleteLensPostDirect(postId: string, signal?: AbortSignal): Promise<void> {
    const { value } = await queryLensGraphQL<{ value: LensPostResult }, { request: { post: string } }>(
        'FireflyLensDeletePost',
        LENS_DELETE_POST_MUTATION,
        { request: { post: await resolveLensPostId(postId, signal) } },
        signal,
    );
    getLensOperationHash(value, 'DeletePostResponse');
}

export async function reportLensPostDirect(postId: string, signal?: AbortSignal): Promise<void> {
    const { value } = await queryLensGraphQL<{ value: unknown }, { request: ReportLensPostRequest }>(
        'FireflyLensReportPost',
        LENS_REPORT_POST_MUTATION,
        { request: { post: await resolveLensPostId(postId, signal), reason: 'SCAM' } },
        signal,
    );
    if (value !== null) throw new Error('Lens report post failed');
}

export async function undoRepostLensPostDirect(postId: string, signal?: AbortSignal): Promise<void> {
    const session = getSessionFromStorage(SessionType.Lens);
    if (!session) throw new Error('Lens session is required to remove a repost');

    const resolvedPostId = await resolveLensPostId(postId, signal);
    const { value: references } = await queryLensGraphQL<
        { value: { items: LensPostReference[] } },
        { request: { referencedPost: string; referenceTypes: ['REPOST_OF'] } }
    >(
        'FireflyLensRepostReferences',
        LENS_REPOST_REFERENCES_QUERY,
        { request: { referencedPost: resolvedPostId, referenceTypes: ['REPOST_OF'] } },
        signal,
    );
    const ownRepost = references.items.find(
        (item) =>
            item.__typename === 'Repost' && item.author?.address.toLowerCase() === session.profileId.toLowerCase(),
    );
    if (!ownRepost?.id) throw new Error('Lens repost not found for the current account');

    await deleteLensPostDirect(ownRepost.id, signal);
}
