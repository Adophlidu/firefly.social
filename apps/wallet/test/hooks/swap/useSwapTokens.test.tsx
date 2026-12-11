/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSwapTokens, type UseSwapTokensOptions } from '#/hooks/swap/useSwapTokens.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { SupportedChain, SwapToken } from '#/providers/swap/types.js';

const EMBEDDED_EVM = '0x1111111111111111111111111111111111111111';
const EMBEDDED_SOL = '2g7WCG5ZkGYrBE8zAFNPIy3Q3fePi3HgtDg2HiFyURAB';
const EXTERNAL_EVM = '0x9999999999999999999999999999999999999999';
const EXTERNAL_SOL = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';

const SUPPORTED_CHAINS: SupportedChain[] = [
    { chainId: 1, chainName: 'Ethereum' },
    { chainId: 137, chainName: 'Polygon' },
    { chainId: 101, chainName: 'Solana' },
];

const mocks = vi.hoisted(() => ({
    endpoint: null as SwapEndpoint | null,
    swapWallets: {
        evmAddress: null as string | null,
        solanaAddress: null as string | null,
        evmWalletName: 'External',
        solanaWalletName: 'Embedded',
        isPrivyReady: true,
        isLoading: false,
    },
    embeddedWallets: {
        evmAddress: null as string | null,
        solanaAddress: null as string | null,
        isPrivyReady: true,
        isLoading: false,
    },
}));

vi.mock('#/store/swapEndpoint.js', () => ({
    getSwapEndpoint: () => {
        if (!mocks.endpoint) throw new Error('Missing test endpoint');
        return mocks.endpoint;
    },
}));

vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useSwapContextWalletAddresses: () => mocks.swapWallets,
    useEmbeddedWalletAddresses: () => mocks.embeddedWallets,
}));

function createToken(chainId: number, address: string, symbol: string, balance: string, price: number): SwapToken {
    return {
        address,
        symbol,
        name: symbol,
        decimals: 6,
        chainId,
        balance,
        price,
    };
}

let currentResult: ReturnType<typeof useSwapTokens> | undefined;
let queryClient: QueryClient;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ options }: { options: UseSwapTokensOptions }) {
    currentResult = useSwapTokens(options);
    return null;
}

async function renderHarness(options: UseSwapTokensOptions) {
    await act(async () => {
        root.render(createElement(QueryClientProvider, { client: queryClient }, createElement(Harness, { options })));
    });
}

async function waitForResult(assertion: () => void) {
    await act(async () => {
        await vi.waitFor(assertion);
    });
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
    mocks.swapWallets = {
        evmAddress: EXTERNAL_EVM,
        solanaAddress: EMBEDDED_SOL,
        evmWalletName: 'MetaMask',
        solanaWalletName: 'Embedded',
        isPrivyReady: true,
        isLoading: false,
    };
    mocks.embeddedWallets = {
        evmAddress: EMBEDDED_EVM,
        solanaAddress: EMBEDDED_SOL,
        isPrivyReady: true,
        isLoading: false,
    };
    mocks.endpoint = {
        getUserTokenBalances: vi.fn(async (walletAddress: string) => {
            if (walletAddress === EMBEDDED_EVM) {
                return [createToken(137, '0xc2132d05d31c914a87c6611c10748aeb04b58e8f', 'USDT', '2.3989', 1)];
            }
            if (walletAddress === EXTERNAL_EVM) {
                return [createToken(1, '0xdac17f958d2ee523a2206206994597c13d831ec7', 'USDT', '675.98', 1)];
            }
            return [];
        }),
        getRecentTokens: vi.fn(async () => []),
        getTrendingTokens: vi.fn(async () => []),
    } as unknown as SwapEndpoint;
});

afterEach(() => {
    act(() => root.unmount());
    queryClient.clear();
    currentResult = undefined;
    mocks.endpoint = null;
    vi.clearAllMocks();
});

describe('useSwapTokens walletScope', () => {
    it('queries only Firefly embedded wallets in embedded scope even when an external wallet is active or passed', async () => {
        await renderHarness({
            walletScope: 'embedded',
            selectedWalletAddress: EXTERNAL_EVM,
            currentChainId: 1,
            hideRecent: true,
            hideTrending: true,
            supportedChains: SUPPORTED_CHAINS,
        });

        await waitForResult(() => {
            expect(currentResult?.isLoading).toBe(false);
            expect(currentResult?.myTokens).toHaveLength(1);
        });

        expect(mocks.endpoint!.getUserTokenBalances).toHaveBeenCalledWith(EMBEDDED_EVM, [1, 137]);
        expect(mocks.endpoint!.getUserTokenBalances).toHaveBeenCalledWith(EMBEDDED_SOL, [101]);
        expect(mocks.endpoint!.getUserTokenBalances).not.toHaveBeenCalledWith(EXTERNAL_EVM, expect.anything());
        expect(currentResult?.myTokens[0]).toMatchObject({ chainId: 137, balance: '2.3989' });
    });

    it('waits for embedded Privy readiness in embedded scope even when swap context is ready via an external wallet', async () => {
        mocks.embeddedWallets = {
            evmAddress: null,
            solanaAddress: null,
            isPrivyReady: false,
            isLoading: true,
        };

        await renderHarness({
            walletScope: 'embedded',
            selectedWalletAddress: EXTERNAL_EVM,
            currentChainId: 1,
            hideRecent: true,
            hideTrending: true,
            supportedChains: SUPPORTED_CHAINS,
        });

        expect(mocks.endpoint!.getUserTokenBalances).not.toHaveBeenCalled();
    });

    it('uses the active swap wallet context and override in default swap scope', async () => {
        await renderHarness({
            selectedWalletAddress: EXTERNAL_SOL,
            currentChainId: 501,
            hideRecent: true,
            hideTrending: true,
            supportedChains: SUPPORTED_CHAINS,
        });

        await waitForResult(() => {
            expect(currentResult?.isLoading).toBe(false);
            expect(currentResult?.myTokens).toHaveLength(1);
        });

        expect(mocks.endpoint!.getUserTokenBalances).toHaveBeenCalledWith(EXTERNAL_EVM, [1, 137]);
        expect(mocks.endpoint!.getUserTokenBalances).toHaveBeenCalledWith(EXTERNAL_SOL, [101]);
        expect(currentResult?.myTokens[0]).toMatchObject({ chainId: 1, balance: '675.98' });
    });
});
