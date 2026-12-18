import { delay } from '@dimensiondev/utils/delay';
import { type Address, type Hash, parseAbiItem } from 'viem';

const ERC20_TRANSFER_EVENT = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)');
const BASELINE_LOOKBACK_BLOCKS = 5n;
const RECOVERY_POLL_INTERVAL_MS = 1500;
const RECOVERY_POLL_MAX_ATTEMPTS = 20;

export interface Erc20TransferLogClient {
    getBlockNumber(): Promise<bigint>;
    getLogs(args: {
        address: Address;
        event: typeof ERC20_TRANSFER_EVENT;
        args: { from: Address; to: Address };
        fromBlock: bigint;
        toBlock: 'latest';
    }): Promise<Array<{ transactionHash: Hash | null; args: { value?: bigint } }>>;
}

export interface Erc20TransferBaseline {
    fromBlock: bigint;
    excludeHashes: Set<string>;
}

/**
 * Captures the block height and recent matching Transfer hashes right before submitting a
 * sponsored ERC-20 transfer, so an uncertain submit can be reconciled against on-chain logs
 * without matching an earlier transfer of the same amount.
 */
export async function captureErc20TransferBaseline({
    client,
    tokenAddress,
    from,
    to,
}: {
    client: Erc20TransferLogClient;
    tokenAddress: Address;
    from: Address;
    to: Address;
}): Promise<Erc20TransferBaseline | null> {
    try {
        const currentBlock = await client.getBlockNumber();
        const lookbackFromBlock =
            currentBlock > BASELINE_LOOKBACK_BLOCKS ? currentBlock - BASELINE_LOOKBACK_BLOCKS : 0n;
        const recentLogs = await client.getLogs({
            address: tokenAddress,
            event: ERC20_TRANSFER_EVENT,
            args: { from, to },
            fromBlock: lookbackFromBlock,
            toBlock: 'latest',
        });
        const excludeHashes = new Set<string>();
        for (const log of recentLogs) {
            if (log.transactionHash) excludeHashes.add(log.transactionHash.toLowerCase());
        }

        return { fromBlock: currentBlock, excludeHashes };
    } catch {
        return null;
    }
}

/**
 * Polls ERC-20 Transfer logs from `baseline.fromBlock` to recover the transaction hash when
 * the free-gas relay timed out or errored after broadcasting a sponsored UserOp on-chain.
 */
export async function waitForConfirmedErc20TransferHash({
    client,
    tokenAddress,
    from,
    to,
    value,
    baseline,
    interval = RECOVERY_POLL_INTERVAL_MS,
    times = RECOVERY_POLL_MAX_ATTEMPTS,
}: {
    client: Erc20TransferLogClient;
    tokenAddress: Address;
    from: Address;
    to: Address;
    value: bigint;
    baseline: Erc20TransferBaseline;
    interval?: number;
    times?: number;
}): Promise<Hash | null> {
    for (let attempt = 1; attempt <= times; attempt += 1) {
        const logs = await client
            .getLogs({
                address: tokenAddress,
                event: ERC20_TRANSFER_EVENT,
                args: { from, to },
                fromBlock: baseline.fromBlock,
                toBlock: 'latest',
            })
            .catch(() => null);

        if (logs) {
            const matched = logs.find(
                (log) =>
                    log.transactionHash &&
                    log.args.value === value &&
                    !baseline.excludeHashes.has(log.transactionHash.toLowerCase()),
            );
            if (matched?.transactionHash) return matched.transactionHash;
        }

        if (attempt < times) await delay(interval);
    }

    return null;
}
