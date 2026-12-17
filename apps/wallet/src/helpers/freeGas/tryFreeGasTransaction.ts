import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { FireflyApiError } from '@dimensiondev/utils/error';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { isFreeGasSupportedChain } from '@dimensiondev/web3/chains/isFreeGasSupportedChain';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import type { Address } from 'viem';

import { queryClient } from '#/configs/queryClient.js';
import { FIREFLY_API_ERROR_CODES, TransactionStatusUncertainError } from '#/constants/error.js';
import { checkFreeGasEligibility } from '#/helpers/freeGas/checkFreeGasEligibility.js';
import { withPinCodeCheck } from '#/helpers/withPinCodeCheck.js';
import { logger } from '#/lib/Logger.js';
import type { FreeGasResponse, FreeGasTx, FreeGasTxType } from '#/providers/types/FreeGas.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export interface TryFreeGasParams {
    chainId: number;
    txType: FreeGasTxType;
    from: Address;
    to: Address;
    data: `0x${string}`;
    value?: string;
}
export type TryFreeGasResult = { type: 'free-gas'; hash: string } | { type: 'fallback' };

/**
 * Failed reasons that prove the relay rejected the transaction before broadcasting it, so paying
 * the gas from the wallet cannot send it twice. Anything else (a timeout above all, FW-7393) may
 * already be on chain and has to stay an error.
 */
const NOT_BROADCAST_FAILED_REASONS = [/gas sponsorship is not enabled/i];

function isNotBroadcastFailedReason(failedReason: string) {
    return NOT_BROADCAST_FAILED_REASONS.some((pattern) => pattern.test(failedReason));
}

// Backend error codes raised strictly before the relay calls Privy sendTransaction (JWT
// auth, payload validation, PrivyCodeGuard, wallet lookup, and the send kill switch).
// All other FireflyApiError codes (e.g. 408 timeout, 1000 unhandled exception) may occur
// after broadcast and must surface as TransactionStatusUncertainError.
const PRE_BROADCAST_API_ERROR_CODES = new Set<number>([
    400, // BadRequestException / ValidationPipe
    401, // AUTH_UNAUTHORIZED
    FIREFLY_API_ERROR_CODES.InvalidParameter, // 1001
    2616, // PRIVY_NO_Valid_EVM_WALLETS
    2625, // PRIVY_NO_VALID_SOLANA_WALLETS
    2650, // PRIVY_CODE_NOT_SET
    2652, // PRIVY_CODE_INVALID
    FIREFLY_API_ERROR_CODES.PinCodeRequired, // 2653
    2655, // PRIVY_CODE_LOCKED_1_MINUTE
    2656, // PRIVY_CODE_LOCKED_24_HOURS
    2705, // PRIVY_SEND_TRANSACTION_DISABLED
    2727, // PRIVY_CODE_TOTP_UNAVAILABLE
    2728, // PRIVY_CODE_SET_IN_ORB
    2729, // PRIVY_CODE_SET_IN_FIREFLY
]);

function isPreBroadcastApiError(error: FireflyApiError): boolean {
    if (error.code !== undefined && PRE_BROADCAST_API_ERROR_CODES.has(error.code)) {
        return true;
    }
    return error.message.includes('Privy code is required');
}

function toUncertainError(error: unknown, fallbackMessage: string): TransactionStatusUncertainError {
    if (TransactionStatusUncertainError.is(error)) return error;
    const message = error instanceof Error && error.message ? error.message : fallbackMessage;
    return new TransactionStatusUncertainError(message, error instanceof Error ? { cause: error } : undefined);
}

async function executeFreeGasTransaction(params: TryFreeGasParams, privyCodeHash?: string): Promise<TryFreeGasResult> {
    const { chainId, txType, from, to, data, value } = params;
    if (!isFreeGasSupportedChain(chainId)) return { type: 'fallback' };

    let txId: string;
    let nonce: number;
    let tx: FreeGasTx;
    try {
        const client = createWagmiPublicClient(chainId, resolvePublicRpcUrl(chainId));

        txId = crypto.randomUUID();
        nonce = await client.getTransactionCount({ address: from, blockTag: 'pending' });

        let gas: bigint;
        try {
            const estimated = await client.estimateGas({
                account: from,
                to,
                data,
                value: value ? BigInt(value) : 0n,
            });
            gas = (estimated * 12n) / 10n;
        } catch {
            gas = 800000n;
        }

        const feeData = await client.estimateFeesPerGas();
        tx = {
            data,
            from,
            gas: `0x${gas.toString(16)}`,
            to,
            value: value ? `0x${BigInt(value).toString(16)}` : '0x0',
        };

        if (feeData.maxFeePerGas && feeData.maxPriorityFeePerGas) {
            tx.maxFeePerGas = `0x${feeData.maxFeePerGas.toString(16)}`;
            tx.maxPriorityFeePerGas = `0x${feeData.maxPriorityFeePerGas.toString(16)}`;
        } else {
            const gasPrice = await client.getGasPrice();
            tx.gasPrice = `0x${gasPrice.toString(16)}`;
        }
    } catch (error) {
        // Nothing has been sent to the relay yet, so falling back to a self-paid tx is safe.
        captureException(ExceptionId.RUNTIME_ERROR, error, {
            handler: 'tryFreeGasTransaction',
            op: 'prepareFreeGasTransaction',
            chainId,
            txType,
        });
        return { type: 'fallback' };
    }

    let apiResult: FreeGasResponse | undefined;
    try {
        apiResult = await getFireflyEndpoint().submitFreeGasTransaction({
            txId,
            chainId,
            txType,
            nonce,
            tx,
            privy_code_hash: privyCodeHash,
        });
    } catch (error) {
        // Only pass through errors known to occur before broadcast (e.g. PIN 2652/2653) so
        // withPinCodeCheck can re-prompt and callers show a confirmed failure without fallback.
        if (error instanceof FireflyApiError && isPreBroadcastApiError(error)) throw error;

        // Once the request leaves the browser, a network failure or gateway timeout may
        // still have broadcast a sponsored ERC-4337 UserOp. Because EIP-7702 sponsorship
        // uses a 2D UserOp nonce instead of the EOA nonce, falling back to a paid EOA tx
        // can send the transfer twice.
        captureException(ExceptionId.RUNTIME_ERROR, error, {
            handler: 'tryFreeGasTransaction',
            op: 'submitFreeGasTransaction',
            chainId,
            txType,
        });
        throw toUncertainError(error, 'Free-gas transaction status could not be confirmed');
    }

    // Only fall back when the backend explicitly proved the transaction was not broadcast.
    if (apiResult?.canFreeGas === false) {
        return { type: 'fallback' };
    }

    if (apiResult?.canFreeGas === true) {
        if (apiResult.failedReason) {
            if (!apiResult.hash && isNotBroadcastFailedReason(apiResult.failedReason)) {
                // Sponsorship is down on the relay side, which nobody notices while this stays silent.
                captureException(ExceptionId.RUNTIME_ERROR, new Error(apiResult.failedReason), {
                    handler: 'tryFreeGasTransaction',
                    op: 'sponsorshipRejected',
                    chainId,
                    txType,
                });
                return { type: 'fallback' };
            }
            throw new TransactionStatusUncertainError(apiResult.failedReason);
        }
        if (apiResult.hash) {
            return { type: 'free-gas', hash: apiResult.hash };
        }
        const missingHashError = new TransactionStatusUncertainError('Free-gas accepted but no hash returned');
        logger.error(missingHashError.message);
        captureException(ExceptionId.RUNTIME_ERROR, missingHashError, {
            handler: 'tryFreeGasTransaction',
            op: 'missingHash',
            chainId,
            txType,
        });
        throw missingHashError;
    }

    const invalidResponseError = new TransactionStatusUncertainError('Unexpected free-gas response');
    captureException(ExceptionId.RUNTIME_ERROR, invalidResponseError, {
        handler: 'tryFreeGasTransaction',
        op: 'invalidResponse',
        chainId,
        txType,
    });
    throw invalidResponseError;
}

export async function tryFreeGasTransaction(params: TryFreeGasParams): Promise<TryFreeGasResult> {
    // FW-8229: eligibility is the backend's call (the day's first token_transfer is free for any
    // token, stablecoins afterwards). A definitive "no" skips the PIN prompt and the doomed submit;
    // a failed check still tries — the backend re-validates on submit anyway. `to` is the tx target
    // the submit sends (the router for swaps), so the preview matches what the backend validates.
    const isEligible = await checkFreeGasEligibility({
        chainId: params.chainId,
        txType: params.txType,
        to: params.to,
    }).catch(() => undefined);
    if (isEligible === false) return { type: 'fallback' };

    const result = await withPinCodeCheck((codeHash) => executeFreeGasTransaction(params, codeHash));
    // A sponsored submit may have consumed the day's free transfer; re-check the Transfer footer.
    if (result.type === 'free-gas') {
        void queryClient.invalidateQueries({ queryKey: ['transfer-free-gas-check'] });
    }
    return result;
}
