import { delay } from '@dimensiondev/utils/delay';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { type Address, erc20Abi, formatUnits, parseUnits } from 'viem';

import { FundsNotArrivedError } from '#/constants/error.js';

/** Leg B runs right after leg A's delivery, when a public-RPC node lagging the chain tip still reports zero. */
const BALANCE_READ_ATTEMPTS = 3;
const BALANCE_READ_RETRY_MS = 4_000;

interface ClampAmountToDeliveredArgs {
    walletAddress: string;
    tokenAddress: string;
    chainId: number;
    decimals: number;
    /** Human-readable amount typed on the Transfer page. */
    amount: string;
}

/**
 * A composite's leg B must spend what leg A actually delivered to the EOA, which is
 * less than the typed amount once the bridge takes its fee: cap the deposit at the
 * on-chain balance so leg B does not revert and strand the funds in the Tokens
 * account (FW-8277).
 */
export async function clampAmountToDelivered({
    walletAddress,
    tokenAddress,
    chainId,
    decimals,
    amount,
}: ClampAmountToDeliveredArgs): Promise<string> {
    const client = createWagmiPublicClient(chainId, resolvePublicRpcUrl(chainId));
    const parsed = parseUnits(amount, decimals);

    let sawZeroBalance = false;
    let lastError: unknown;
    for (let attempt = 1; attempt <= BALANCE_READ_ATTEMPTS; attempt += 1) {
        try {
            const balance = await client.readContract({
                abi: erc20Abi,
                address: tokenAddress as Address,
                functionName: 'balanceOf',
                args: [walletAddress as Address],
            });
            if (balance > 0n) return formatUnits(balance < parsed ? balance : parsed, decimals);
            sawZeroBalance = true;
        } catch (error) {
            lastError = error;
        }

        if (attempt < BALANCE_READ_ATTEMPTS) await delay(BALANCE_READ_RETRY_MS);
    }

    // A read that kept answering zero means the funds really are not there yet; reads
    // that never answered leave the funds status unknown, so surface the RPC error.
    if (!sawZeroBalance && lastError !== undefined) throw lastError;
    throw new FundsNotArrivedError();
}
