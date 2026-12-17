import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { erc20Abi, type Address } from 'viem';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Connector } from 'wagmi';

import { TransactionStatusUncertainError } from '#/constants/error.js';
import { EthereumTransfer } from '#/providers/ethereum/Transfer.js';
import type { Token } from '#/providers/types/Transfer.js';

const mocks = vi.hoisted(() => ({
    submitFreeGasTransaction: vi.fn(),
    checkFreeGasEligibility: vi.fn(),
    writeContract: vi.fn(),
    sendTransaction: vi.fn(),
    getChainId: vi.fn(),
    getAccount: vi.fn(),
    getBalance: vi.fn(),
    switchEthereumChain: vi.fn(),
}));

vi.mock('#/configs/wagmiClient.js', () => ({ config: {} }));
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { invalidateQueries: vi.fn() } }));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ submitFreeGasTransaction: mocks.submitFreeGasTransaction }),
}));
vi.mock('#/helpers/freeGas/checkFreeGasEligibility.js', () => ({
    checkFreeGasEligibility: mocks.checkFreeGasEligibility,
}));
vi.mock('#/helpers/withPinCodeCheck.js', () => ({
    withPinCodeCheck: <T>(callback: (pinCodeHash?: string) => Promise<T>) => callback('mock-pin'),
}));
vi.mock('#/providers/ethereum/getDefaultGas.js', () => ({
    getDefaultGas: vi.fn().mockResolvedValue({ gasPrice: 336_000_000_000n, gas: 0, gasLimit: 50_000n }),
}));
vi.mock('@dimensiondev/web3/chains/isFreeGasSupportedChain', () => ({ isFreeGasSupportedChain: () => true }));
vi.mock('@dimensiondev/web3/utils/resolvePublicRpcUrl', () => ({
    resolvePublicRpcUrl: () => 'http://localhost:8545',
}));
vi.mock('@dimensiondev/web3/utils/getTokenAbiForWagmi', () => ({ getTokenAbiForWagmi: () => erc20Abi }));
vi.mock('@dimensiondev/web3/utils/isNativeTokenDebank', () => ({ isNativeTokenDebank: () => false }));
vi.mock('@dimensiondev/web3/actions/switchEthereumChain', () => ({ switchEthereumChain: mocks.switchEthereumChain }));
vi.mock('@dimensiondev/web3/actions/getBalanceOf', () => ({ getBalanceOf: vi.fn() }));
vi.mock('@dimensiondev/web3/actions/waitForEthereumTransaction', () => ({ waitForEthereumTransaction: vi.fn() }));
vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({
    createWagmiPublicClient: () => ({
        getTransactionCount: vi.fn().mockResolvedValue(6),
        estimateGas: vi.fn().mockResolvedValue(60_000n),
        estimateFeesPerGas: vi.fn().mockResolvedValue({
            maxFeePerGas: 300_000_000_000n,
            maxPriorityFeePerGas: 30_000_000_000n,
        }),
        getGasPrice: vi.fn().mockResolvedValue(280_000_000_000n),
    }),
}));
vi.mock('wagmi/actions', () => ({
    getAccount: mocks.getAccount,
    getBalance: mocks.getBalance,
    getChainId: mocks.getChainId,
    sendTransaction: mocks.sendTransaction,
    writeContract: mocks.writeContract,
}));

const SENDER: Address = '0x595fa5a05f18f51a9d068a6f65f9ab49d1d82ad8';
const RECIPIENT: Address = '0x5700560633f9d27fb7c657950d5a1e17955c0fa2';
const POLYGON_USDC: Token<number, Address> = {
    id: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
    chainId: 137,
    decimals: 6,
    symbol: 'USDC',
    name: 'USDC',
} as Token<number, Address>;

const privyConnector = {
    id: PRIVY_CONNECTOR_ID,
    getChainId: async () => 137,
    getAccounts: async () => [SENDER],
} as unknown as Connector;

describe('EthereumTransfer.transfer free-gas fallback boundary', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.checkFreeGasEligibility.mockResolvedValue(true);
        mocks.getChainId.mockReturnValue(137);
        mocks.getAccount.mockReturnValue({ address: SENDER });
        mocks.writeContract.mockResolvedValue('0xpaid');
    });

    it('never falls back to writeContract when the free-gas submit fails ambiguously', async () => {
        mocks.submitFreeGasTransaction.mockRejectedValue(new TypeError('Failed to fetch'));

        await expect(
            EthereumTransfer.transfer({
                token: POLYGON_USDC,
                to: RECIPIENT,
                amount: '10',
                connector: privyConnector,
            }),
        ).rejects.toBeInstanceOf(TransactionStatusUncertainError);

        expect(mocks.writeContract).not.toHaveBeenCalled();
    });

    it('never falls back to writeContract when the relay accepts with neither hash nor failedReason', async () => {
        mocks.submitFreeGasTransaction.mockResolvedValue({ canFreeGas: true, hash: '', failedReason: '' });

        await expect(
            EthereumTransfer.transfer({
                token: POLYGON_USDC,
                to: RECIPIENT,
                amount: '10',
                connector: privyConnector,
            }),
        ).rejects.toBeInstanceOf(TransactionStatusUncertainError);

        expect(mocks.writeContract).not.toHaveBeenCalled();
    });

    it('falls back to writeContract when the backend explicitly returns canFreeGas: false', async () => {
        mocks.submitFreeGasTransaction.mockResolvedValue({ canFreeGas: false, hash: '', failedReason: '' });

        await expect(
            EthereumTransfer.transfer({
                token: POLYGON_USDC,
                to: RECIPIENT,
                amount: '10',
                connector: privyConnector,
            }),
        ).resolves.toBe('0xpaid');

        expect(mocks.writeContract).toHaveBeenCalledTimes(1);
    });
});
