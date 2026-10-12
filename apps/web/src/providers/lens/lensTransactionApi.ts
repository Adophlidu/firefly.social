import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';
import type { SelfFundedTransactionRequest, SponsoredTransactionRequest, TxHash } from '@lens-protocol/client';

import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import { sendSelfFundedTransaction } from '#/providers/lens/sendSelfFundedTransaction.js';
import { sendSponsoredTransaction } from '#/providers/lens/sendSponsoredTransaction.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/transactions.ts
export const LENS_TRANSACTION_RESULT_FIELDS = `
            ... on SponsoredTransactionRequest {
                reason
                raw {
                    __typename
                    type
                    to
                    from
                    nonce
                    gasLimit
                    maxFeePerGas
                    maxPriorityFeePerGas
                    data
                    value
                    chainId
                    customData {
                        __typename
                        gasPerPubdata
                        factoryDeps
                        customSignature
                        paymasterParams {
                            paymaster
                            paymasterInput
                        }
                    }
                }
            }
            ... on SelfFundedTransactionRequest {
                reason
                raw {
                    __typename
                    type
                    from
                    to
                    nonce
                    gasLimit
                    maxPriorityFeePerGas
                    maxFeePerGas
                    data
                    value
                    chainId
                }
            }
            ... on TransactionWillFail {
                reason
            }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/transactions.ts#L83-L91
const LENS_TRANSACTION_STATUS_QUERY = `
    query FireflyLensTransactionStatus($request: TransactionStatusRequest!) {
        value: transactionStatus(request: $request) {
            __typename
            ... on FailedTransactionStatus {
                reason
            }
        }
    }
`;

export type LensTransactionOperation =
    | { __typename: string; hash: TxHash }
    | SponsoredTransactionRequest
    | SelfFundedTransactionRequest
    | { __typename: string; reason: string };

interface LensTransactionStatus {
    __typename: string;
    reason?: string;
}

export async function waitForLensTransaction(
    txHash: TxHash,
    signal?: AbortSignal,
    operationName = 'FireflyLensTransactionStatus',
) {
    await retry(
        async () => {
            const { value } = await queryLensGraphQL<{ value: LensTransactionStatus }, { request: { txHash: string } }>(
                operationName,
                LENS_TRANSACTION_STATUS_QUERY,
                { request: { txHash } },
                signal,
            );
            if (value.__typename === 'FinishedTransactionStatus') return;
            if (value.__typename === 'FailedTransactionStatus') {
                throw new Error(value.reason || 'Lens transaction failed');
            }
            throw new InvalidResultError();
        },
        { signal },
    );
}

export async function completeLensTransaction(
    result: LensTransactionOperation,
    signal?: AbortSignal,
    operationName?: string,
) {
    if ('hash' in result) {
        await waitForLensTransaction(result.hash, signal, operationName);
        return result.hash;
    }

    let txHash: TxHash;
    if (result.__typename === 'SelfFundedTransactionRequest' && 'raw' in result) {
        txHash = await sendSelfFundedTransaction(result.raw);
    } else if (result.__typename === 'SponsoredTransactionRequest' && 'raw' in result) {
        txHash = await sendSponsoredTransaction(result.raw);
    } else if ('reason' in result) {
        throw new Error(result.reason);
    } else {
        throw new Error('Lens operation failed');
    }

    await waitForLensTransaction(txHash, signal, operationName);
    return txHash;
}
