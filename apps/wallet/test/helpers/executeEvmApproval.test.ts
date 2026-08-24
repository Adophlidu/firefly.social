import { decodeFunctionData, erc20Abi } from 'viem';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { encodeExactStockApproval, executeEvmApproval } from '../../src/helpers/swap/executeEvmApproval.js';
import type { SwapEndpoint } from '../../src/providers/swap/swapEndpoint.js';

const mocks = vi.hoisted(() => ({
    readContract: vi.fn(),
}));

vi.mock('wagmi/actions', () => ({
    readContract: mocks.readContract,
    sendTransaction: vi.fn(),
}));

beforeEach(() => {
    vi.clearAllMocks();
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
});
