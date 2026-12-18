import { describe, expect, it, vi } from 'vitest';

import {
    captureErc20TransferBaseline,
    type Erc20TransferLogClient,
    waitForConfirmedErc20TransferHash,
} from '#/helpers/freeGas/waitForConfirmedErc20Transfer.js';

const TOKEN = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';
const FROM = '0x1111111111111111111111111111111111111111';
const TO = '0x2Df1c51E09aECF9cacB7bc98cB1742757f163dF7';
const PRIOR_HASH = '0x0000000000000000000000000000000000000000000000000000000000000001';
const NEW_HASH = '0x0000000000000000000000000000000000000000000000000000000000000002';

function createClient({
    getBlockNumber = vi.fn().mockResolvedValue(100n),
    getLogs = vi.fn().mockResolvedValue([]),
}: {
    getBlockNumber?: ReturnType<typeof vi.fn>;
    getLogs?: ReturnType<typeof vi.fn>;
} = {}) {
    return { getBlockNumber, getLogs } as unknown as Erc20TransferLogClient;
}

describe('captureErc20TransferBaseline', () => {
    it('captures the current block and excludes recent matching transfer hashes', async () => {
        const getLogs = vi
            .fn()
            .mockResolvedValue([{ transactionHash: PRIOR_HASH.toUpperCase(), args: { value: 20n } }]);
        const client = createClient({ getBlockNumber: vi.fn().mockResolvedValue(100n), getLogs });

        const baseline = await captureErc20TransferBaseline({ client, tokenAddress: TOKEN, from: FROM, to: TO });

        expect(baseline).toEqual({
            fromBlock: 100n,
            excludeHashes: new Set([PRIOR_HASH]),
        });
        expect(getLogs).toHaveBeenCalledWith(expect.objectContaining({ fromBlock: 95n, toBlock: 'latest' }));
    });

    it('returns null when the RPC baseline lookup fails', async () => {
        const client = createClient({ getBlockNumber: vi.fn().mockRejectedValue(new Error('rpc down')) });

        await expect(
            captureErc20TransferBaseline({ client, tokenAddress: TOKEN, from: FROM, to: TO }),
        ).resolves.toBeNull();
    });
});

describe('waitForConfirmedErc20TransferHash', () => {
    it('recovers a new transfer hash matching the value while skipping prior hashes and different amounts', async () => {
        const getLogs = vi
            .fn()
            .mockRejectedValueOnce(new Error('rate limited'))
            .mockResolvedValueOnce([
                { transactionHash: PRIOR_HASH, args: { value: 20_000_000n } },
                { transactionHash: NEW_HASH, args: { value: 10_000_000n } },
            ])
            .mockResolvedValueOnce([
                { transactionHash: PRIOR_HASH, args: { value: 20_000_000n } },
                { transactionHash: NEW_HASH, args: { value: 20_000_000n } },
            ]);
        const client = createClient({ getLogs });

        await expect(
            waitForConfirmedErc20TransferHash({
                client,
                tokenAddress: TOKEN,
                from: FROM,
                to: TO,
                value: 20_000_000n,
                baseline: { fromBlock: 100n, excludeHashes: new Set([PRIOR_HASH]) },
                interval: 0,
                times: 4,
            }),
        ).resolves.toBe(NEW_HASH);
        expect(getLogs).toHaveBeenCalledTimes(3);
    });

    it('returns null when no matching transfer lands within the budget', async () => {
        const getLogs = vi.fn().mockResolvedValue([]);
        const client = createClient({ getLogs });

        await expect(
            waitForConfirmedErc20TransferHash({
                client,
                tokenAddress: TOKEN,
                from: FROM,
                to: TO,
                value: 20_000_000n,
                baseline: { fromBlock: 100n, excludeHashes: new Set() },
                interval: 0,
                times: 3,
            }),
        ).resolves.toBeNull();
        expect(getLogs).toHaveBeenCalledTimes(3);
    });
});
