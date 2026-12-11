/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTokenBalance } from '#/hooks/useTokenBalance.js';
import type { SwapToken } from '#/providers/swap/types.js';

const SOL_WALLET = '2g7WCG5ZkGYrBE8zAFNPIy3Q3fePi3HgtDg2HiFyURAB';
const SOL_USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

const mocks = vi.hoisted(() => ({
    getUserTokenBalancesMultiChain: vi.fn(),
}));

vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useSwapContextWalletAddresses: () => ({ isPrivyReady: true }),
}));

vi.mock('#/store/fireflySession.js', async () => {
    const { atom } = await import('jotai');
    return { fireflySessionTokenAtom: atom<string | null>('test-session-token') };
});

vi.mock('#/store/swapEndpoint.js', () => ({
    getSwapEndpoint: () => ({
        getUserTokenBalancesMultiChain: mocks.getUserTokenBalancesMultiChain,
    }),
}));

let currentResult: ReturnType<typeof useTokenBalance> | undefined;
let queryClient: QueryClient;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ chainId }: { chainId: number }) {
    currentResult = useTokenBalance({
        walletAddress: SOL_WALLET,
        address: SOL_USDC,
        chainId,
    });
    return null;
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(document.createElement('div'));
    mocks.getUserTokenBalancesMultiChain.mockResolvedValue(
        new Map<string, SwapToken[]>([
            [
                SOL_WALLET.toLowerCase(),
                [
                    {
                        address: SOL_USDC,
                        symbol: 'USDC',
                        name: 'USD Coin',
                        decimals: 6,
                        chainId: 501,
                        balance: '42.5',
                        price: 1,
                    },
                ],
            ],
        ]),
    );
});

afterEach(() => {
    act(() => root.unmount());
    queryClient.clear();
    currentResult = undefined;
    vi.clearAllMocks();
});

describe('useTokenBalance', () => {
    it('matches normalized Solana chain IDs across 101 and 501', async () => {
        await act(async () => {
            root.render(
                createElement(QueryClientProvider, { client: queryClient }, createElement(Harness, { chainId: 101 })),
            );
        });

        await act(async () => {
            await vi.waitFor(() => {
                expect(currentResult?.isSuccess).toBe(true);
            });
        });

        expect(currentResult?.data).toMatchObject({
            address: SOL_USDC,
            chainId: 501,
            balance: '42.5',
        });
    });
});
