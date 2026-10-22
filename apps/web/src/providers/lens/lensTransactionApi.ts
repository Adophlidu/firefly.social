import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';
import type { SelfFundedTransactionRequest, SponsoredTransactionRequest, TxHash } from '@lens-protocol/client';

import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import { refreshLensSession } from '#/providers/lens/refreshLensSession.js';
import { sendSelfFundedTransaction } from '#/providers/lens/sendSelfFundedTransaction.js';
import { sendSponsoredTransaction } from '#/providers/lens/sendSponsoredTransaction.js';
import type { LensSession } from '#/providers/lens/Session.js';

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

export interface LensTransactionStatus {
    __typename: string;
    reason?: string;
}

export type LensTransactionQuery = (
    operationName: string,
    query: string,
    variables: { request: { txHash: string } },
    signal?: AbortSignal,
) => Promise<{ value: LensTransactionStatus }>;

const queryLensTransaction: LensTransactionQuery = (operationName, query, variables, signal) =>
    queryLensGraphQL<{ value: LensTransactionStatus }, { request: { txHash: string } }>(
        operationName,
        query,
        variables,
        signal,
    );

export type LensTransactionWaiter = (txHash: TxHash, signal?: AbortSignal) => Promise<void>;

export type LensSessionRefreshedHandler = (session: LensSession) => void;

export function createLensTransactionWaiter(
    session: LensSession,
    onSessionRefreshed?: LensSessionRefreshedHandler,
): LensTransactionWaiter {
    let activeSession = session;
    const query: LensTransactionQuery = (operationName, queryText, variables, signal) =>
        queryLensGraphQL(operationName, queryText, variables, signal, {
            accessToken: activeSession.token,
            refreshAccessToken: async () => {
                const currentSession = activeSession;
                const refreshedSession = await refreshLensSession(currentSession);
                activeSession = refreshedSession;
                onSessionRefreshed?.(refreshedSession);
                return { accessToken: refreshedSession.token };
            },
        });

    return (txHash, signal) => waitForLensTransaction(txHash, signal, undefined, query);
}

export async function waitForLensTransaction(
    txHash: TxHash,
    signal?: AbortSignal,
    operationName = 'FireflyLensTransactionStatus',
    query: LensTransactionQuery = queryLensTransaction,
) {
    await retry(
        async () => {
            const { value } = await query(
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
    query?: LensTransactionQuery,
) {
    if ('hash' in result) {
        await waitForLensTransaction(result.hash, signal, operationName, query);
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

    await waitForLensTransaction(txHash, signal, operationName, query);
    return txHash;
}
