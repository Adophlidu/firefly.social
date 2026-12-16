import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { type Account, type Chain, createClient, custom, type Transport, walletActions, type WalletClient } from 'viem';

import { FetchError } from '#/constants/error.js';
import { getFireflyErrorCode } from '#/helpers/getFireflyErrorCode.js';
import { signOrbVoteTypedData } from '#/providers/firefly/endpoint/signOrbVoteTypedData.js';

// 2730: the typed data is not an Orb vote; 2731: no Privy signer wallet.
const EXPECTED_REFUSAL_CODES = new Set([2730, 2731]);

/** A refusal the fallback handles: not worth an exception report. */
function isExpectedRefusal(error: unknown) {
    // The endpoint is not deployed on every backend yet.
    if (error instanceof FetchError && error.status === 404) return true;
    const code = getFireflyErrorCode(error);
    return code !== undefined && EXPECTED_REFUSAL_CODES.has(code);
}

/**
 * Wraps the Privy wallet client used for Orb poll votes so the vote's typed-data signature goes
 * through the PIN-free backend endpoint. Every other request, and the signature itself when the
 * endpoint refuses or is not deployed, goes to the wrapped client (the Firefly wallet, which asks
 * for the PIN).
 */
export function createOrbVoteSigningClient(
    privyClient: WalletClient<Transport, Chain, Account>,
): WalletClient<Transport, Chain, Account> {
    return createClient({
        chain: privyClient.chain,
        account: privyClient.account,
        name: 'Orb Vote Signing Client',
        transport: (options) =>
            custom({
                async request({ method, params }) {
                    if (method === 'eth_signTypedData_v4' && Array.isArray(params) && typeof params[1] === 'string') {
                        try {
                            return await signOrbVoteTypedData(params[1]);
                        } catch (error) {
                            if (!isExpectedRefusal(error)) {
                                captureException(ExceptionId.RUNTIME_ERROR, error, {
                                    handler: 'createOrbVoteSigningClient',
                                    op: 'signOrbVoteTypedData',
                                });
                            }
                        }
                    }
                    return privyClient.request({ method, params } as Parameters<typeof privyClient.request>[0]);
                },
            })({ ...options, retryCount: 0 }),
    }).extend(walletActions);
}
