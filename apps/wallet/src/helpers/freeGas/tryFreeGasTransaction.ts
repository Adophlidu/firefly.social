import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { isFreeGasSupportedChain } from '@dimensiondev/web3/chains/isFreeGasSupportedChain';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import type { Address } from 'viem';

import { queryClient } from '#/configs/queryClient.js';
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

async function executeFreeGasTransaction(params: TryFreeGasParams, privyCodeHash?: string): Promise<TryFreeGasResult> {
    let apiResult: FreeGasResponse | undefined;
    try {
        const { chainId, txType, from, to, data, value } = params;

        if (!isFreeGasSupportedChain(chainId)) return { type: 'fallback' } as const;

        const client = createWagmiPublicClient(chainId, resolvePublicRpcUrl(chainId));

        const txId = crypto.randomUUID();
        const nonce = await client.getTransactionCount({ address: from, blockTag: 'pending' });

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
        const tx: FreeGasTx = {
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

        apiResult = await getFireflyEndpoint().submitFreeGasTransaction({
            txId,
            chainId,
            txType,
            nonce,
            tx,
            privy_code_hash: privyCodeHash,
        });
    } catch (error) {
        // Falling back to host signing is intentional, but free-gas submit failures were
        // entirely invisible — capture them (with chain/txType) for debugging.
        // (chainId/txType are block-scoped to the try above, so read them off params.)
        captureException(ExceptionId.RUNTIME_ERROR, error, {
            handler: 'tryFreeGasTransaction',
            op: 'submitFreeGasTransaction',
            chainId: params.chainId,
            txType: params.txType,
        });
        return { type: 'fallback' };
    }

    // Check response OUTSIDE try/catch so errors (e.g. timeout) propagate to callers
    if (apiResult?.canFreeGas) {
        if (apiResult.failedReason) {
            if (!apiResult.hash && isNotBroadcastFailedReason(apiResult.failedReason)) {
                // Sponsorship is down on the relay side, which nobody notices while this stays silent.
                captureException(ExceptionId.RUNTIME_ERROR, new Error(apiResult.failedReason), {
                    handler: 'tryFreeGasTransaction',
                    op: 'sponsorshipRejected',
                    chainId: params.chainId,
                    txType: params.txType,
                });
                return { type: 'fallback' };
            }
            throw new Error(apiResult.failedReason);
        }
        if (apiResult.hash) {
            return { type: 'free-gas', hash: apiResult.hash };
        }
        logger.error('Free-gas accepted but no hash returned');
    }

    return { type: 'fallback' };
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
