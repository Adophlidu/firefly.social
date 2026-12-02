import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

// The mock factory for the endpoint needs the same fn reference the tests drive,
// so create it in a hoisted scope that runs before vi.mock factories execute.
const { submitFreeGasTransaction, checkFreeGasEligibility, invalidateQueries } = vi.hoisted(() => ({
    submitFreeGasTransaction: vi.fn(),
    checkFreeGasEligibility: vi.fn(),
    invalidateQueries: vi.fn(),
}));

vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ submitFreeGasTransaction }),
}));

vi.mock('#/helpers/freeGas/checkFreeGasEligibility.js', () => ({ checkFreeGasEligibility }));

vi.mock('#/configs/queryClient.js', () => ({ queryClient: { invalidateQueries } }));

// Bypass the pin-code workflow entirely; pass a fake code hash straight through.
vi.mock('#/helpers/withPinCodeCheck.js', () => ({
    withPinCodeCheck: <T>(callback: (pinCodeHash?: string) => Promise<T>) => callback('mock-pin'),
}));

vi.mock('@dimensiondev/web3/chains/isFreeGasSupportedChain', () => ({ isFreeGasSupportedChain: () => true }));

vi.mock('@dimensiondev/web3/utils/resolvePublicRpcUrl', () => ({
    resolvePublicRpcUrl: () => 'http://localhost:8545',
}));

vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({
    createWagmiPublicClient: () => ({
        getTransactionCount: vi.fn().mockResolvedValue(0),
        estimateGas: vi.fn().mockResolvedValue(21000n),
        estimateFeesPerGas: vi.fn().mockResolvedValue({
            maxFeePerGas: 1_000_000_000n,
            maxPriorityFeePerGas: 1_000_000_000n,
        }),
        getGasPrice: vi.fn().mockResolvedValue(1_000_000_000n),
    }),
}));

const params = {
    chainId: 1,
    txType: FreeGasTxType.TokenTransfer,
    from: '0x0000000000000000000000000000000000000001',
    to: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', // USDC
    data: '0x',
    value: '0',
} as const;

// A non-stablecoin token: eligible only through the day's-first-transfer rule (FW-8229).
const mocaParams = {
    ...params,
    to: '0x0000000000000000000000000000000000000c0a',
} as const;

describe('tryFreeGasTransaction', () => {
    beforeEach(() => {
        submitFreeGasTransaction.mockReset();
        invalidateQueries.mockReset();
        // Eligible by default so the submit-outcome tests exercise the submit path.
        checkFreeGasEligibility.mockResolvedValue(true);
    });

    // FW-7393: the backend returns HTTP 200 with { canFreeGas: true, hash: '', failedReason }
    // on a free-gas timeout. This must surface as a rejection so callers can clear their
    // pending/loading state instead of hanging forever.
    it('rejects when the backend reports a timeout via failedReason', async () => {
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: true,
            hash: '',
            failedReason: 'operation was aborted due to timeout',
        });

        await expect(tryFreeGasTransaction(params)).rejects.toThrow('operation was aborted due to timeout');
    });

    // The relay refused before broadcasting (sponsorship switched off on the Privy app): the
    // wallet pays the gas itself instead of the transfer failing.
    it('falls back when the relay rejected the tx before broadcasting it', async () => {
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: true,
            hash: '',
            failedReason: 'Gas sponsorship is not enabled.',
        });

        await expect(tryFreeGasTransaction(params)).resolves.toEqual({ type: 'fallback' });
        expect(invalidateQueries).not.toHaveBeenCalled();
    });

    it('returns a free-gas result with the hash on success', async () => {
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: true,
            hash: '0xabc',
            failedReason: '',
        });

        await expect(tryFreeGasTransaction(params)).resolves.toEqual({ type: 'free-gas', hash: '0xabc' });
    });

    it('returns fallback when the backend says the tx cannot be free-gas', async () => {
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: false,
            hash: '',
            failedReason: '',
        });

        await expect(tryFreeGasTransaction(params)).resolves.toEqual({ type: 'fallback' });
    });

    // Behaviour contract: only an explicit failedReason propagates. Transient/network
    // errors stay swallowed and fall back to a paid tx, matching the existing catch block.
    it('returns fallback on transient/network errors rather than throwing', async () => {
        submitFreeGasTransaction.mockRejectedValue(new Error('network'));

        await expect(tryFreeGasTransaction(params)).resolves.toEqual({ type: 'fallback' });
    });

    it('falls back without submitting when the eligibility check says no', async () => {
        checkFreeGasEligibility.mockResolvedValue(false);

        await expect(tryFreeGasTransaction(params)).resolves.toEqual({ type: 'fallback' });
        expect(submitFreeGasTransaction).not.toHaveBeenCalled();
        expect(invalidateQueries).not.toHaveBeenCalled();
    });

    it('submits a non-stablecoin token when the check passes (day-first transfer, FW-8229)', async () => {
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: true,
            hash: '0xabc',
            failedReason: '',
        });

        await expect(tryFreeGasTransaction(mocaParams)).resolves.toEqual({ type: 'free-gas', hash: '0xabc' });
        expect(checkFreeGasEligibility).toHaveBeenCalledWith(expect.objectContaining({ to: mocaParams.to }));
        expect(submitFreeGasTransaction).toHaveBeenCalledTimes(1);
        // The sponsored submit may have used the day's free transfer: the Transfer footer re-checks.
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['transfer-free-gas-check'] });
    });

    it('still tries the submit when the eligibility check itself fails', async () => {
        checkFreeGasEligibility.mockRejectedValue(new Error('network'));
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: false,
            hash: '',
            failedReason: '',
        });

        await expect(tryFreeGasTransaction(params)).resolves.toEqual({ type: 'fallback' });
        expect(submitFreeGasTransaction).toHaveBeenCalledTimes(1);
    });
});
