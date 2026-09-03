import { type Address, ExecutionRevertedError, type Hex } from 'viem';
import type { Config } from 'wagmi';
import { estimateGas } from 'wagmi/actions';

// 2M is enough for any swap/approve; caps runaway estimates from misbehaving RPCs
const MAX_SWAP_GAS_LIMIT = 2_000_000n;
// Used when eth_estimateGas fails
const FALLBACK_GAS_LIMIT = 800_000n;
// JSON-RPC code for contract execution errors (viem's ExecutionRevertedError.code)
const EXECUTION_ERROR_RPC_CODE = 3;
const EXECUTION_REVERTED_PATTERN = /execution reverted/i;
// Balance shortfalls: geth/Alchemy's "insufficient funds for gas * price + value" and geth/OP-stack's
// "gas required exceeds allowance" (= exceeds the account's affordable gas). viem maps both to
// ExecutionRevertedError, but they only prove the SENDER can't pay — a sponsored (free-gas) tx
// would still succeed — so they must never be treated as a revert verdict.
const GAS_BALANCE_SHORTFALL_PATTERN = /insufficient funds for gas \* price \+ value|gas required exceeds allowance/i;
// Guard against pathological (or cyclic) error cause chains
const MAX_ERROR_CHAIN_DEPTH = 10;

interface ErrorLike {
    code?: unknown;
    message?: unknown;
    shortMessage?: unknown;
    cause?: unknown;
}

// A revert during gas estimation proves the transaction would also revert on-chain.
function isExecutionRevertedError(err: unknown): boolean {
    let current: unknown = err;
    for (let depth = 0; depth < MAX_ERROR_CHAIN_DEPTH && typeof current === 'object' && current !== null; depth += 1) {
        const { code, message, shortMessage, cause } = current as ErrorLike;
        if (
            (typeof message === 'string' && GAS_BALANCE_SHORTFALL_PATTERN.test(message)) ||
            (typeof shortMessage === 'string' && GAS_BALANCE_SHORTFALL_PATTERN.test(shortMessage))
        ) {
            return false;
        }
        if (current instanceof ExecutionRevertedError) return true;
        if (code === EXECUTION_ERROR_RPC_CODE) return true;
        if (typeof message === 'string' && EXECUTION_REVERTED_PATTERN.test(message)) return true;
        if (typeof shortMessage === 'string' && EXECUTION_REVERTED_PATTERN.test(shortMessage)) {
            return true;
        }
        current = cause;
    }

    return false;
}

// The quote's gas hint may be a placeholder (e.g. '21000'), so it can only raise the fallback.
function resolveFallbackGasLimit(hint: bigint | undefined): bigint {
    return hint !== undefined && hint > FALLBACK_GAS_LIMIT ? hint : FALLBACK_GAS_LIMIT;
}

export async function estimateSwapGas(
    config: Config,
    params: {
        chainId: number;
        to: Address;
        data: Hex;
        value: bigint;
        account: Address;
    },
    options?: {
        // Gas hint from the quote API, used instead of the flat fallback when it exceeds it
        fallbackGasLimit?: bigint;
    },
): Promise<bigint> {
    let gasLimit: bigint;
    try {
        gasLimit = await estimateGas(config, {
            chainId: params.chainId,
            to: params.to,
            data: params.data,
            value: params.value,
            account: params.account,
        });
    } catch (err) {
        // Broadcasting a transaction that already reverted in estimation burns the user's gas fee.
        if (isExecutionRevertedError(err)) throw err;
        console.warn('Gas estimation failed, using fallback', err);
        gasLimit = resolveFallbackGasLimit(options?.fallbackGasLimit);
    }

    gasLimit = (gasLimit * 12n) / 10n;
    return gasLimit > MAX_SWAP_GAS_LIMIT ? MAX_SWAP_GAS_LIMIT : gasLimit;
}
