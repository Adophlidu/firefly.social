import type { JoinGroupResult } from '@lens-protocol/client';

import { queryFireflyLensGraphQL } from '#/providers/firefly-lens/fireflyLensGraphQL.js';
import { FIREFLY_LENS_TRANSACTION_RESULT_FIELDS } from '#/providers/firefly-lens/fireflyLensOperationFields.js';
import { waitForFireflyLensTransaction } from '#/providers/firefly-lens/fireflyLensTransactionApi.js';
import { fireflyLensSessionClientHolder } from '#/providers/firefly-lens/LensSessionClientHolder.js';
import { handleOperationWithLensChain } from '#/providers/lens/handleOperationWithLensChain.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/group.ts#L97-L141
// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/primitives.ts#L525-L565
const FIREFLY_LENS_JOIN_GROUP_MUTATION = `
    mutation FireflyLensJoinGroup($request: JoinGroupRequest!) {
        value: joinGroup(request: $request) {
            __typename
            ... on JoinGroupResponse {
                hash
            }
            ... on GroupOperationValidationFailed {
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

export async function joinFireflyLensGroupDirect(group: `0x${string}`, signal?: AbortSignal) {
    const sessionClient = fireflyLensSessionClientHolder.sessionClient;
    const { value } = await queryFireflyLensGraphQL<
        { value: JoinGroupResult | null },
        { request: { group: `0x${string}` } }
    >('FireflyLensJoinGroup', FIREFLY_LENS_JOIN_GROUP_MUTATION, { request: { group } }, signal, sessionClient);
    if (!value) throw new Error('Firefly Lens join group returned no operation result');

    await handleOperationWithLensChain(value, true, waitForFireflyLensTransaction);
}
