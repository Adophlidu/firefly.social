import type { ErrorResponse, SelfFundedTransactionRequest, SponsoredTransactionRequest } from '@lens-protocol/client';

import { type LensTransactionWaiter, waitForLensTransaction } from '#/providers/lens/lensTransactionApi.js';
import { sendSelfFundedTransaction } from '#/providers/lens/sendSelfFundedTransaction.js';
import { sendSponsoredTransaction } from '#/providers/lens/sendSponsoredTransaction.js';
import type { OperationResult } from '#/providers/types/Lens.js';

function isSelfFundedTransactionRequest(x: { __typename: string }): x is SelfFundedTransactionRequest {
    return x.__typename === 'SelfFundedTransactionRequest';
}

function isSponsoredTransactionRequest(x: { __typename: string }): x is SponsoredTransactionRequest {
    return x.__typename === 'SponsoredTransactionRequest';
}

class LensValidationError extends Error {
    override name = 'ValidationError';

    constructor(override readonly cause: ErrorResponse<string>) {
        super(cause.reason);
    }
}

export async function handleOperationWithLensChain<T extends string, E extends string>(
    result: OperationResult<T, E>,
    waitForTransaction = true,
    waitForTransactionFn: LensTransactionWaiter = waitForLensTransaction,
) {
    if ('hash' in result) {
        return result.hash;
    }

    if (isSelfFundedTransactionRequest(result)) {
        const hash = await sendSelfFundedTransaction(result.raw);
        if (waitForTransaction) {
            await waitForTransactionFn(hash);
        }
        return hash;
    }

    if (isSponsoredTransactionRequest(result)) {
        const hash = await sendSponsoredTransaction(result.raw);
        if (waitForTransaction) {
            await waitForTransactionFn(hash);
        }
        return hash;
    }

    if ('reason' in result) {
        throw new Error(result.reason);
    }

    throw new LensValidationError(result);
}
