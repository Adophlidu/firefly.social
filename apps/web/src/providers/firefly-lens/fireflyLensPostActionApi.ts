import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';
import type { PostResult, SessionClient } from '@lens-protocol/client';

import { LensClubGatedError } from '#/constants/error.js';
import { queryFireflyLensGraphQL } from '#/providers/firefly-lens/fireflyLensGraphQL.js';
import { FIREFLY_LENS_TRANSACTION_RESULT_FIELDS } from '#/providers/firefly-lens/fireflyLensOperationFields.js';
import { waitForFireflyLensTransaction } from '#/providers/firefly-lens/fireflyLensTransactionApi.js';
import { fireflyLensSessionClientHolder } from '#/providers/firefly-lens/LensSessionClientHolder.js';
import type { LensPostRules } from '#/providers/lens/formatLensPostRules.js';
import { handleOperationWithLensChain } from '#/providers/lens/handleOperationWithLensChain.js';
import { resolveClubGateAddress } from '#/providers/lens/resolveClubGateAddress.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/post.ts#L1-L60
// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/post.ts#L242-L253
// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/primitives.ts#L525-L565
const FIREFLY_LENS_POST_MUTATION = `
    mutation FireflyLensCreatePost($request: CreatePostRequest!) {
        value: post(request: $request) {
            __typename
            ... on PostResponse {
                hash
            }
            ... on PostOperationValidationFailed {
                __typename
                unsatisfiedRules {
                    __typename
                    required {
                        __typename
                        rule
                        reason
                        message
                        config {
                            __typename
                            ... on AddressKeyValue {
                                key
                                address
                            }
                        }
                    }
                    anyOf {
                        __typename
                        rule
                        reason
                        message
                        config {
                            __typename
                            ... on AddressKeyValue {
                                key
                                address
                            }
                        }
                    }
                }
                reason
            }
${FIREFLY_LENS_TRANSACTION_RESULT_FIELDS}
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/post.ts#L82-L90
const FIREFLY_LENS_POST_BY_TRANSACTION_QUERY = `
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

interface CreateFireflyLensPostRequest {
    contentUri: string;
    feed?: string;
    rules?: LensPostRules;
    commentOn?: { post: string };
}

interface FireflyLensPostByTransaction {
    __typename: 'Post' | 'Repost';
    id: string;
}

async function fetchPostIdByTransaction(txHash: string, signal?: AbortSignal) {
    const { value } = await queryFireflyLensGraphQL<
        { value: FireflyLensPostByTransaction | null },
        { request: { txHash: string } }
    >('FireflyLensPostByTransaction', FIREFLY_LENS_POST_BY_TRANSACTION_QUERY, { request: { txHash } }, signal);
    if (!value) throw new InvalidResultError();
    return value.id;
}

async function completePostOperation(result: PostResult | null, sessionClient: SessionClient, signal?: AbortSignal) {
    if (!result) throw new Error('Firefly Lens post returned no operation result');

    if (result.__typename === 'PostOperationValidationFailed') {
        const clubAddress = resolveClubGateAddress(result.unsatisfiedRules);
        if (clubAddress) throw new LensClubGatedError(clubAddress, { cause: result.reason });
    }

    const txHash = await handleOperationWithLensChain(result, true, waitForFireflyLensTransaction);
    const postId = await retry((retrySignal) => fetchPostIdByTransaction(txHash, retrySignal), { signal });
    return { postId };
}

async function createFireflyLensPost(
    request: CreateFireflyLensPostRequest,
    signal?: AbortSignal,
): Promise<{ postId: string }> {
    const sessionClient = fireflyLensSessionClientHolder.sessionClient;
    const { value } = await queryFireflyLensGraphQL<
        { value: PostResult | null },
        { request: CreateFireflyLensPostRequest }
    >('FireflyLensCreatePost', FIREFLY_LENS_POST_MUTATION, { request }, signal, sessionClient);
    return completePostOperation(value, sessionClient, signal);
}

export function publishFireflyLensPostDirect(
    contentUri: string,
    rules?: LensPostRules,
    feed?: string,
    signal?: AbortSignal,
) {
    return createFireflyLensPost(
        {
            contentUri,
            ...(feed ? { feed } : {}),
            ...(rules ? { rules } : {}),
        },
        signal,
    );
}

export function commentFireflyLensPostDirect(postId: string, contentUri: string, feed?: string, signal?: AbortSignal) {
    return createFireflyLensPost(
        {
            contentUri,
            commentOn: { post: postId },
            ...(feed ? { feed } : {}),
        },
        signal,
    );
}
