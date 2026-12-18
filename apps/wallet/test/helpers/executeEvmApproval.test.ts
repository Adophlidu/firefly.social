import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { decodeFunctionData, encodeFunctionData, erc20Abi, maxUint256 } from 'viem';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TransactionStatusUncertainError } from '#/constants/error.js';
import {
    buildVerifiedApprovalCalldata,
    encodeExactStockApproval,
    executeEvmApproval,
} from '../../src/helpers/swap/executeEvmApproval.js';
import type { SwapEndpoint } from '../../src/providers/swap/swapEndpoint.js';
import { FreeGasTxType } from '../../src/providers/types/FreeGas.js';

const mocks = vi.hoisted(() => ({
    readContract: vi.fn(),
    sendTransaction: vi.fn(),
    tryFreeGasTransaction: vi.fn(),
    waitForEthereumTransaction: vi.fn(),
}));

vi.mock('wagmi/actions', () => ({
    readContract: mocks.readContract,
    sendTransaction: mocks.sendTransaction,
}));

vi.mock('#/helpers/freeGas/tryFreeGasTransaction.js', () => ({
    tryFreeGasTransaction: mocks.tryFreeGasTransaction,
}));

vi.mock('@dimensiondev/utils/delay', () => ({
    delay: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@dimensiondev/web3/actions/waitForEthereumTransaction', () => ({
    waitForEthereumTransaction: mocks.waitForEthereumTransaction,
}));

beforeEach(() => {
    vi.clearAllMocks();
    mocks.sendTransaction.mockResolvedValue('0xhash');
    mocks.tryFreeGasTransaction.mockResolvedValue({ type: 'fallback' });
    mocks.waitForEthereumTransaction.mockResolvedValue(undefined);
});

describe('encodeExactStockApproval', () => {
    it('binds approval calldata to the reviewed spender and exact amount', () => {
        const spender = '0x2c34A2Fb1d0b4f55de51E1d0bDEfaDDce6b7cDD6';
        const amount = 20_000_000_000_000_000_000n;
        const data = encodeExactStockApproval(spender, amount);

        expect(decodeFunctionData({ abi: erc20Abi, data })).toEqual({
            functionName: 'approve',
            args: [spender, amount],
        });
    });
});

describe('executeEvmApproval', () => {
    it.each([
        [1, '0x40aA958dd87FC8305b97f2BA922CDdCa374bcD7f'],
        [56, '0x2c34A2Fb1d0b4f55de51E1d0bDEfaDDce6b7cDD6'],
        [42161, '0x70cBb871E8f30Fc8Ce23609E9E0Ea87B6b222F58'],
        [4663, '0x42170295F1173c9e5874ea9d00c6d137E1a4f53d'],
    ])('accepts the trusted stock approval contract on chain %i', async (chainId, spender) => {
        const endpoint = {
            getStockApproveTransaction: vi.fn().mockResolvedValue({
                data: '0xapprove',
                dexContractAddress: spender,
            }),
        } as unknown as SwapEndpoint;
        mocks.readContract.mockResolvedValue(1_000_000n);

        await expect(
            executeEvmApproval({
                endpoint,
                fromToken: {
                    address: '0x3333333333333333333333333333333333333333',
                    symbol: 'USDC',
                    name: 'USD Coin',
                    decimals: 6,
                    chainId,
                },
                fromAmount: '1',
                chainId,
                walletAddress: '0x1111111111111111111111111111111111111111',
                routerAddress: '',
                isStockSwap: true,
            }),
        ).resolves.toBeUndefined();
        expect(mocks.readContract).toHaveBeenCalledOnce();
    });

    it('rejects an untrusted stock spender before reading allowance or requesting a signature', async () => {
        const endpoint = {
            getStockApproveTransaction: vi.fn().mockResolvedValue({
                data: '0xapprove',
                dexContractAddress: '0x5555555555555555555555555555555555555555',
            }),
        } as unknown as SwapEndpoint;

        await expect(
            executeEvmApproval({
                endpoint,
                fromToken: {
                    address: '0x3333333333333333333333333333333333333333',
                    symbol: 'USDC',
                    name: 'USD Coin',
                    decimals: 6,
                    chainId: 56,
                },
                fromAmount: '1',
                chainId: 56,
                walletAddress: '0x1111111111111111111111111111111111111111',
                routerAddress: '',
                isStockSwap: true,
            }),
        ).rejects.toThrow('Untrusted stock approval spender');
        expect(mocks.readContract).not.toHaveBeenCalled();
    });

    it('rejects aggregator approval calldata whose spender differs from the declared contract', async () => {
        const endpoint = {
            getCrossChainApproveTransaction: vi.fn().mockResolvedValue({
                data: encodeFunctionData({
                    abi: erc20Abi,
                    functionName: 'approve',
                    args: ['0x5555555555555555555555555555555555555555', maxUint256],
                }),
                dexContractAddress: '0x4444444444444444444444444444444444444444',
                gasLimit: '100000',
            }),
        } as unknown as SwapEndpoint;
        mocks.readContract.mockResolvedValue(0n);

        await expect(
            executeEvmApproval({
                endpoint,
                fromToken: {
                    address: '0x3333333333333333333333333333333333333333',
                    symbol: 'USDC',
                    name: 'USD Coin',
                    decimals: 6,
                    chainId: 1,
                },
                fromAmount: '1',
                chainId: 1,
                toChainId: 137,
                toTokenAddress: '0x6666666666666666666666666666666666666666',
                walletAddress: '0x1111111111111111111111111111111111111111',
                routerAddress: '',
            }),
        ).rejects.toThrow('Token approval spender does not match the swap contract');
    });
});

describe('executeEvmApproval free-gas routing', () => {
    const spender = '0x4444444444444444444444444444444444444444';
    const amount = 1_000_000n;

    function setupEndpoint() {
        return {
            getCrossChainApproveTransaction: vi.fn().mockResolvedValue({
                data: encodeFunctionData({
                    abi: erc20Abi,
                    functionName: 'approve',
                    args: [spender, amount],
                }),
                dexContractAddress: spender,
                gasLimit: '100000',
            }),
        } as unknown as SwapEndpoint;
    }

    function approvalParams(connector?: { id: string }) {
        return {
            endpoint: setupEndpoint(),
            fromToken: {
                address: '0x3333333333333333333333333333333333333333',
                symbol: 'USDC',
                name: 'USD Coin',
                decimals: 6,
                chainId: 1,
            },
            fromAmount: '1',
            chainId: 1,
            toChainId: 137,
            toTokenAddress: '0x6666666666666666666666666666666666666666',
            walletAddress: '0x1111111111111111111111111111111111111111',
            routerAddress: '',
            connector,
            requestHostEvmRpc: vi.fn().mockResolvedValue('0xhosthash'),
        };
    }

    it.each([
        ['an external wallet connector', { id: 'metaMask' }],
        ['a host signer (no local connector)', undefined],
    ])('never routes %s through the free-gas relay', async (_label, connector) => {
        mocks.readContract.mockResolvedValue(0n);

        await executeEvmApproval(approvalParams(connector));

        expect(mocks.tryFreeGasTransaction).not.toHaveBeenCalled();
    });

    it('routes the embedded wallet connector through the free-gas relay', async () => {
        mocks.readContract.mockResolvedValue(0n);

        await executeEvmApproval(approvalParams({ id: PRIVY_CONNECTOR_ID }));

        expect(mocks.tryFreeGasTransaction).toHaveBeenCalledOnce();
        expect(mocks.tryFreeGasTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ txType: FreeGasTxType.TokenApprove, from: approvalParams().walletAddress }),
        );
    });

    it('signs the approval with the external connector when free gas is unavailable', async () => {
        mocks.readContract.mockResolvedValue(0n);
        const connector = { id: 'metaMask' };

        await executeEvmApproval(approvalParams(connector));

        expect(mocks.sendTransaction).toHaveBeenCalledOnce();
        expect(mocks.sendTransaction).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ connector, account: approvalParams().walletAddress }),
        );
    });

    it('succeeds without fallback when an uncertain free-gas approval lands on-chain', async () => {
        mocks.readContract.mockResolvedValueOnce(0n).mockResolvedValueOnce(0n).mockResolvedValueOnce(amount);
        mocks.tryFreeGasTransaction.mockRejectedValue(
            new TransactionStatusUncertainError('operation was aborted due to timeout'),
        );

        await expect(executeEvmApproval(approvalParams({ id: PRIVY_CONNECTOR_ID }))).resolves.toBeUndefined();
        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(mocks.waitForEthereumTransaction).not.toHaveBeenCalled();
    });

    it('rethrows TransactionStatusUncertainError when allowance never updates after an uncertain free-gas approval', async () => {
        const uncertain = new TransactionStatusUncertainError('operation was aborted due to timeout');
        mocks.readContract.mockResolvedValue(0n);
        mocks.tryFreeGasTransaction.mockRejectedValue(uncertain);

        await expect(executeEvmApproval(approvalParams({ id: PRIVY_CONNECTOR_ID }))).rejects.toBe(uncertain);
        expect(mocks.sendTransaction).not.toHaveBeenCalled();
    });
});

describe('buildVerifiedApprovalCalldata', () => {
    const spender = '0x4444444444444444444444444444444444444444';
    const amount = 1_000_000n;

    function approveCalldata(to: `0x${string}`, value: bigint) {
        return encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [to, value] });
    }

    it('re-encodes the exact swap amount for the declared spender', () => {
        const data = buildVerifiedApprovalCalldata({
            calldata: approveCalldata(spender, amount),
            expectedSpender: spender.toUpperCase().replace('0X', '0x'),
            amount,
        });

        expect(decodeFunctionData({ abi: erc20Abi, data })).toEqual({
            functionName: 'approve',
            args: [spender, amount],
        });
    });

    it('rejects calldata that is not an ERC-20 approve', () => {
        const transfer = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [spender, amount] });
        expect(() => buildVerifiedApprovalCalldata({ calldata: transfer, expectedSpender: spender, amount })).toThrow(
            'not an ERC-20 approve',
        );
        expect(() => buildVerifiedApprovalCalldata({ calldata: undefined, expectedSpender: spender, amount })).toThrow(
            'not an ERC-20 approve',
        );
    });

    it('rejects a spender other than the declared swap contract', () => {
        const attacker = '0x5555555555555555555555555555555555555555';
        expect(() =>
            buildVerifiedApprovalCalldata({
                calldata: approveCalldata(attacker, amount),
                expectedSpender: spender,
                amount,
            }),
        ).toThrow('spender does not match');
    });

    it('rejects an allowance above the swap amount', () => {
        expect(() =>
            buildVerifiedApprovalCalldata({
                calldata: approveCalldata(spender, maxUint256),
                expectedSpender: spender,
                amount,
            }),
        ).toThrow('exceeds the swap amount');
    });
});
