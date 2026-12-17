import { FireflyApiError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FIREFLY_API_ERROR_CODES, TransactionStatusUncertainError } from '#/constants/error.js';
import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

// The mock factory for the endpoint needs the same fn reference the tests drive,
// so create it in a hoisted scope that runs before vi.mock factories execute.
const { submitFreeGasTransaction, checkFreeGasEligibility, invalidateQueries, getTransactionCount } = vi.hoisted(
    () => ({
        submitFreeGasTransaction: vi.fn(),
        checkFreeGasEligibility: vi.fn(),
        invalidateQueries: vi.fn(),
        getTransactionCount: vi.fn(),
    }),
);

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
        getTransactionCount,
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
        getTransactionCount.mockReset().mockResolvedValue(0);
        // Eligible by default so the submit-outcome tests exercise the submit path.
        checkFreeGasEligibility.mockResolvedValue(true);
    });

    // FW-7393: the backend returns HTTP 200 with { canFreeGas: true, hash: '', failedReason }
    // on a free-gas timeout. This must surface as a rejection so callers can clear their
    // pending/loading state instead of hanging forever.
    it('rejects as uncertain when the backend reports a timeout via failedReason', async () => {
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: true,
            hash: '',
            failedReason: 'operation was aborted due to timeout',
        });

        await expect(tryFreeGasTransaction(params)).rejects.toSatisfy(
            (error: unknown) =>
                TransactionStatusUncertainError.is(error) && error.message === 'operation was aborted due to timeout',
        );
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

    // Once the submit request leaves the browser, a network or gateway error may still have
    // broadcast a sponsored ERC-4337 UserOp (which uses a 2D nonce, not the EOA nonce), so
    // falling back to a paid EOA transaction can send the transfer twice.
    it('rejects as uncertain on transient/network errors instead of falling back', async () => {
        const networkError = new TypeError('Failed to fetch');
        submitFreeGasTransaction.mockRejectedValue(networkError);

        await expect(tryFreeGasTransaction(params)).rejects.toSatisfy(
            (error: unknown) =>
                TransactionStatusUncertainError.is(error) &&
                error.message === 'Failed to fetch' &&
                error.cause === networkError,
        );
    });

    it.each([
        ['PIN required', FIREFLY_API_ERROR_CODES.PinCodeRequired, 'Privy code is required'],
        ['invalid PIN', 2652, '1 Failed PIN code attempt.'],
        ['PIN locked', 2655, 'PIN locked'],
        ['unauthorized', 401, 'Unauthorized'],
    ])('rethrows known pre-broadcast FireflyApiError (%s, code %i) unchanged', async (_label, code, message) => {
        const apiError = new FireflyApiError(message, code);
        submitFreeGasTransaction.mockRejectedValue(apiError);

        await expect(tryFreeGasTransaction(params)).rejects.toBe(apiError);
    });

    it.each([
        ['request timeout', 408, 'Request Timeout'],
        ['unknown backend error', 1000, 'Unknown exception'],
        ['bad gateway', 502, 'Bad Gateway'],
        ['missing code', undefined, 'Unexpected error'],
    ])('wraps ambiguous FireflyApiError (%s) in TransactionStatusUncertainError', async (_label, code, message) => {
        const apiError = new FireflyApiError(message, code);
        submitFreeGasTransaction.mockRejectedValue(apiError);

        await expect(tryFreeGasTransaction(params)).rejects.toSatisfy(
            (error: unknown) =>
                TransactionStatusUncertainError.is(error) && error.message === message && error.cause === apiError,
        );
    });

    it('rejects as uncertain when canFreeGas is true with neither hash nor failedReason', async () => {
        submitFreeGasTransaction.mockResolvedValue({
            canFreeGas: true,
            hash: '',
            failedReason: '',
        });

        await expect(tryFreeGasTransaction(params)).rejects.toBeInstanceOf(TransactionStatusUncertainError);
    });

    it('rejects as uncertain when the submit response is missing canFreeGas', async () => {
        submitFreeGasTransaction.mockResolvedValue(undefined);

        await expect(tryFreeGasTransaction(params)).rejects.toBeInstanceOf(TransactionStatusUncertainError);
    });

    it('still falls back when RPC preparation fails before submitting', async () => {
        getTransactionCount.mockRejectedValue(new Error('rpc down'));

        await expect(tryFreeGasTransaction(params)).resolves.toEqual({ type: 'fallback' });
        expect(submitFreeGasTransaction).not.toHaveBeenCalled();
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
