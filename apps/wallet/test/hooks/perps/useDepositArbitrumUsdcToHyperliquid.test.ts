// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TransactionStatusUncertainError } from '#/constants/error.js';
import { ARBITRUM_CHAIN_ID, HYPERLIQUID_DEPOSIT_ADDRESS } from '#/constants/hyperliquid.js';
import { useDepositArbitrumUsdcToHyperliquid } from '#/hooks/perps/useDepositArbitrumUsdcToHyperliquid.js';

const EMBEDDED = '0x1111111111111111111111111111111111111111';
const PRIOR_HASH = '0x0000000000000000000000000000000000000000000000000000000000000001';
const RECOVERED_HASH = '0x0000000000000000000000000000000000000000000000000000000000000002';

const mocks = vi.hoisted(() => ({
    enqueueLoadingMessage: vi.fn(),
    getBlockNumber: vi.fn(),
    getLogs: vi.fn(),
    invalidatePerpsQueries: vi.fn(),
    resolveEvmConnector: vi.fn(),
    simulateContract: vi.fn(),
    switchEvmConnectorChain: vi.fn(),
    tryFreeGasTransaction: vi.fn(),
    waitForTransactionReceipt: vi.fn(),
    writeContract: vi.fn(),
}));

vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({
    createWagmiPublicClient: () => ({
        getBlockNumber: mocks.getBlockNumber,
        getLogs: mocks.getLogs,
        estimateContractGas: vi.fn(),
        getGasPrice: vi.fn(),
        getBalance: vi.fn(),
    }),
}));
vi.mock('@dimensiondev/web3/utils/resolvePublicRpcUrl', () => ({
    resolvePublicRpcUrl: () => 'http://localhost:8545',
}));
vi.mock('@tanstack/react-query', () => ({
    useMutation: (options: unknown) => options,
    useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('wagmi', () => ({ useConfig: () => ({}) }));
vi.mock('wagmi/actions', () => ({
    simulateContract: mocks.simulateContract,
    waitForTransactionReceipt: mocks.waitForTransactionReceipt,
    writeContract: mocks.writeContract,
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueLoadingMessage: mocks.enqueueLoadingMessage }));
vi.mock('#/helpers/freeGas/tryFreeGasTransaction.js', () => ({
    tryFreeGasTransaction: mocks.tryFreeGasTransaction,
}));
vi.mock('#/helpers/invalidatePerpsQueries.js', () => ({
    invalidatePerpsQueries: mocks.invalidatePerpsQueries,
}));
vi.mock('#/helpers/resolveEvmConnector.js', () => ({
    resolveEvmConnector: mocks.resolveEvmConnector,
    switchEvmConnectorChain: mocks.switchEvmConnectorChain,
}));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({
    withSkipPinCodeCheck: (callback: () => Promise<unknown>) => callback(),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedEvmWalletContext: () => ({ address: EMBEDDED }),
}));

function mount(onProgress?: (phase: string) => void) {
    return useDepositArbitrumUsdcToHyperliquid({ toastId: 'toast', onProgress }) as unknown as {
        mutationFn(amount: string): Promise<string>;
    };
}

describe('useDepositArbitrumUsdcToHyperliquid uncertain free-gas recovery', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.resolveEvmConnector.mockResolvedValue({ id: 'privy' });
        mocks.switchEvmConnectorChain.mockResolvedValue(undefined);
        mocks.simulateContract.mockResolvedValue({ request: { gas: 100_000n } });
        mocks.getBlockNumber.mockResolvedValue(500n);
        mocks.waitForTransactionReceipt.mockResolvedValue({ status: 'success' });
        mocks.invalidatePerpsQueries.mockResolvedValue(undefined);
    });

    it('recovers the tx hash from Arbitrum Transfer logs when a sponsored deposit times out after broadcasting', async () => {
        const onProgress = vi.fn();
        mocks.getLogs
            // Pre-submit baseline contains an older identical deposit that must be ignored.
            .mockResolvedValueOnce([{ transactionHash: PRIOR_HASH, args: { value: 20_000_000n } }])
            // First recovery poll only sees the older transfer.
            .mockResolvedValueOnce([{ transactionHash: PRIOR_HASH, args: { value: 20_000_000n } }])
            // Second recovery poll sees the newly mined sponsored transfer.
            .mockResolvedValueOnce([
                { transactionHash: PRIOR_HASH, args: { value: 20_000_000n } },
                { transactionHash: RECOVERED_HASH, args: { value: 20_000_000n } },
            ]);
        mocks.tryFreeGasTransaction.mockRejectedValue(
            new TransactionStatusUncertainError('operation was aborted due to timeout'),
        );

        await expect(mount(onProgress).mutationFn('20')).resolves.toBe(RECOVERED_HASH);

        expect(mocks.writeContract).not.toHaveBeenCalled();
        expect(onProgress).toHaveBeenCalledWith('confirming');
        expect(mocks.waitForTransactionReceipt).toHaveBeenCalledWith(expect.anything(), {
            hash: RECOVERED_HASH,
            chainId: ARBITRUM_CHAIN_ID,
        });
        expect(mocks.invalidatePerpsQueries).toHaveBeenCalledOnce();
        expect(mocks.getLogs).toHaveBeenLastCalledWith(
            expect.objectContaining({
                args: { from: EMBEDDED, to: HYPERLIQUID_DEPOSIT_ADDRESS },
                fromBlock: 500n,
            }),
        );
    });

    it('rethrows TransactionStatusUncertainError without falling back when no matching Transfer lands', async () => {
        const uncertain = new TransactionStatusUncertainError('operation was aborted due to timeout');
        mocks.getLogs.mockResolvedValue([]);
        mocks.tryFreeGasTransaction.mockRejectedValue(uncertain);

        await expect(mount().mutationFn('20')).rejects.toBe(uncertain);

        expect(mocks.writeContract).not.toHaveBeenCalled();
        expect(mocks.waitForTransactionReceipt).not.toHaveBeenCalled();
    });
});
