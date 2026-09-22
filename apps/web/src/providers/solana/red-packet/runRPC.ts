import { web3 } from '@coral-xyz/anchor';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { solana } from '@dimensiondev/web3/chains/sol';

import { requestRPC } from '#/providers/solana/requestRPC.js';
import type { GetTransactionResponse } from '#/providers/types/Solana.js';

interface MethodsBuilder {
    rpc: (options?: web3.ConfirmOptions) => Promise<string>;
}

export async function runRPC(builder: MethodsBuilder) {
    try {
        return await builder.rpc({ commitment: 'confirmed' });
    } catch (error) {
        if (error instanceof web3.TransactionExpiredTimeoutError && error.signature) {
            // Hoist into a const so the narrowing holds inside the closures below.
            const signature = error.signature;
            const result = await runInSafeAsync(
                () =>
                    requestRPC<GetTransactionResponse>(solana.id, {
                        method: 'getTransaction',
                        params: [signature, 'jsonParsed'],
                    }),
                {
                    onError: (recoveryError) =>
                        captureException(ExceptionId.RUNTIME_ERROR, recoveryError, {
                            handler: 'runRPC',
                            op: 'recoverTransactionStatus',
                            signature,
                        }),
                },
            );
            if (result?.result && result.result.meta?.status?.Ok === null) {
                return signature;
            }
        }
        throw error;
    }
}
