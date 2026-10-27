import { delay } from '@dimensiondev/utils/delay';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { type Address, erc20Abi, formatUnits, parseUnits } from 'viem';

import { FundsNotArrivedError } from '#/constants/error.js';

/** Leg B runs right after leg A's delivery, when a public-RPC node lagging the chain tip still reports nothing new. */
const BALANCE_READ_ATTEMPTS = 3;
const BALANCE_READ_RETRY_MS = 4_000;

export interface TokenBalanceArgs {
    walletAddress: string;
    tokenAddress: string;
    chainId: number;
}

interface ClampAmountToDeliveredArgs extends TokenBalanceArgs {
    decimals: number;
    /** Human-readable amount typed on the Transfer page. */
    amount: string;
    /** The balance before leg A ran; without it the whole balance counts as delivered. */
    baseline?: bigint;
    /** Spend the whole delivered delta instead of capping at `amount` — for sends with no client-side amount-out. */
    uncapped?: boolean;
    /** Balance reader override; the default is the EVM ERC-20 read, sends also deliver Solana tokens. */
    readBalance?: (args: TokenBalanceArgs) => Promise<bigint>;
}

/** The EOA's raw balance of an ERC-20 token, read from the chain's public RPC. */
export function readTokenBalance({ walletAddress, tokenAddress, chainId }: TokenBalanceArgs): Promise<bigint> {
    const client = createWagmiPublicClient(chainId, resolvePublicRpcUrl(chainId));
    return client.readContract({
        abi: erc20Abi,
        address: tokenAddress as Address,
        functionName: 'balanceOf',
        args: [walletAddress as Address],
    });
}

/**
 * A composite's leg B must spend what leg A actually delivered to the EOA, which is
 * less than the typed amount once the bridge takes its fee: cap the deposit at the
 * balance gained since `baseline` so leg B does not revert and strand the funds in
 * the Tokens account, nor spend funds the EOA already held (FW-8277).
 */
export async function clampAmountToDelivered({
    walletAddress,
    tokenAddress,
    chainId,
    decimals,
    amount,
    baseline = 0n,
    uncapped = false,
    readBalance = readTokenBalance,
}: ClampAmountToDeliveredArgs): Promise<string> {
    const parsed = parseUnits(amount, decimals);

    let sawNothingDelivered = false;
    let lastError: unknown;
    for (let attempt = 1; attempt <= BALANCE_READ_ATTEMPTS; attempt += 1) {
        try {
            const delivered = (await readBalance({ walletAddress, tokenAddress, chainId })) - baseline;
            if (delivered > 0n) {
                if (uncapped) return formatUnits(delivered, decimals);
                return formatUnits(delivered < parsed ? delivered : parsed, decimals);
            }
            sawNothingDelivered = true;
        } catch (error) {
            lastError = error;
        }

        if (attempt < BALANCE_READ_ATTEMPTS) await delay(BALANCE_READ_RETRY_MS);
    }

    // A read that kept answering nothing new means the funds really are not there yet; reads
    // that never answered leave the funds status unknown, so surface the RPC error.
    if (!sawNothingDelivered && lastError !== undefined) throw lastError;
    throw new FundsNotArrivedError();
}
