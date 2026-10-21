import type { TxHash } from '@lens-protocol/client';

import { queryFireflyLensGraphQL } from '#/providers/firefly-lens/fireflyLensGraphQL.js';
import { type LensTransactionQuery, waitForLensTransaction } from '#/providers/lens/lensTransactionApi.js';

const queryFireflyLensTransaction: LensTransactionQuery = (operationName, query, variables, signal) =>
    queryFireflyLensGraphQL(operationName, query, variables, signal);

export function waitForFireflyLensTransaction(txHash: TxHash, signal?: AbortSignal) {
    return waitForLensTransaction(txHash, signal, 'FireflyLensTransactionStatus', queryFireflyLensTransaction);
}
