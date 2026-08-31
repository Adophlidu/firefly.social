/// @vitest-environment jsdom

import { web3 } from '@coral-xyz/anchor';
import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { SwapAccessPath } from '@dimensiondev/enums';
import { i18n } from '@lingui/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import bs58 from 'bs58';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { encodeFunctionData, parseAbi } from 'viem';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SwapExecutionErrorCode, useSwapExecuteCore } from '../../src/hooks/swap/useSwapExecuteCore.js';
import { getStockSwapQuoteQueryKey, useSwapQuoteCore } from '../../src/hooks/swap/useSwapQuoteCore.js';
import type { SwapEndpoint } from '../../src/providers/swap/swapEndpoint.js';
import type { StockQuote, SwapToken } from '../../src/providers/swap/types.js';

const mocks = vi.hoisted(() => ({
    endpoint: null as SwapEndpoint | null,
    estimateSwapGas: vi.fn().mockResolvedValue(21_000n),
    waitForEthereumTransaction: vi.fn().mockResolvedValue(undefined),
    executeEvmApproval: vi.fn().mockResolvedValue(undefined),
    switchEvmConnectorChain: vi.fn().mockResolvedValue(undefined),
    walletRequest: vi.fn().mockResolvedValue('0xsigned'),
    sendTransaction: vi.fn().mockResolvedValue('0xhash'),
    switchSolanaConnection: vi.fn().mockResolvedValue(undefined),
    signAndBroadcastSolanaTransaction: vi.fn().mockResolvedValue('solana-hash'),
    solanaWallets: [] as Array<{
        address: string;
        name: string;
        connected: boolean;
        connection: { connectorId: string; accounts: Array<{ address: string }> };
    }>,
}));

vi.mock('@dimensiondev/web3/actions', () => ({
    estimateSwapGas: mocks.estimateSwapGas,
    waitForEthereumTransaction: mocks.waitForEthereumTransaction,
}));
vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn().mockResolvedValue(undefined) }));
vi.mock('wagmi', () => ({
    useConnections: () => [
        {
            accounts: ['0x1111111111111111111111111111111111111111'],
            connector: { id: 'privy' },
        },
    ],
}));
vi.mock('wagmi/actions', () => ({
    getWalletClient: vi.fn().mockResolvedValue({ request: mocks.walletRequest }),
    sendTransaction: mocks.sendTransaction,
}));
vi.mock('#/configs/wagmiClient.js', () => ({ config: {} }));
vi.mock('#/connectors/PrivySolanaWalletAdapter.js', () => ({ privySolanaProvider: {} }));
vi.mock('#/helpers/freeGas/tryFreeGasTransaction.js', () => ({ tryFreeGasTransaction: vi.fn() }));
vi.mock('#/helpers/getErrorMessage.js', () => ({
    getUserFacingErrorMessage: (error: unknown) => ({
        message: error instanceof Error ? error.message : String(error),
        details: error instanceof Error ? error.message : String(error),
    }),
}));
vi.mock('#/helpers/resolveEvmConnector.js', () => ({
    switchEvmConnectorChain: mocks.switchEvmConnectorChain,
}));
vi.mock('#/helpers/signAndBroadcastSolanaTransaction.js', () => ({
    signAndBroadcastSolanaTransaction: mocks.signAndBroadcastSolanaTransaction,
}));
vi.mock('#/helpers/swap/executeEvmApproval.js', () => ({ executeEvmApproval: mocks.executeEvmApproval }));
vi.mock('#/helpers/toastLoading.js', () => ({ toastLoading: vi.fn() }));
vi.mock('#/hooks/useAppKitSolanaWallets.js', () => ({ useAppKitSolanaWallets: () => mocks.solanaWallets }));
vi.mock('#/lib/Logger.js', () => ({ logger: { error: vi.fn() } }));
vi.mock('@reown/appkit-controllers', () => ({
    ConnectionController: { switchConnection: mocks.switchSolanaConnection },
    ProviderController: { state: { providers: { solana: null } } },
}));
vi.mock('#/store/swapEndpoint.js', () => ({
    getSwapEndpoint: () => {
        if (!mocks.endpoint) throw new Error('Missing test endpoint');
        return mocks.endpoint;
    },
}));
vi.mock('sonner', () => ({
    toast: { dismiss: vi.fn(), error: vi.fn() },
}));

const walletAddress = '0x1111111111111111111111111111111111111111';
const receiverAddress = '0x2222222222222222222222222222222222222222';
const approvedCommissionInfos = [
    {
        feePercent: '4000000',
        referrerWalletAddress: '0xd062f5fa55ce562ef27f2ef946da26ef9ea2caaa',
        flag: '72370055773322622139731865630429942408293740416025352524660990004945706024960',
    },
    {
        feePercent: '1000000',
        referrerWalletAddress: '0xfa00a9ed787f3793db668bff3e6e6e7db0f92a1b',
        flag: '72822368621905888528105189790620129548345576293625510977940121192476616687616',
    },
] as const;
const fromToken: SwapToken = {
    address: '0x3333333333333333333333333333333333333333',
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    chainId: 1,
};
const toToken: SwapToken = {
    address: '0x4444444444444444444444444444444444444444',
    symbol: 'AAPLx',
    name: 'Apple',
    decimals: 18,
    chainId: 1,
    isStockToken: true,
};
const classicRouterAbi = parseAbi([
    'function dagSwapTo(uint256 orderId, address receiver, (uint256 fromToken, address toToken, uint256 fromTokenAmount, uint256 minReturnAmount, uint256 deadLine) baseRequest, (address[] mixAdapters, address[] assetTo, uint256[] rawData, bytes[] extraData, uint256 fromToken)[] batches)',
]);

function createClassicCalldata() {
    return encodeFunctionData({
        abi: classicRouterAbi,
        functionName: 'dagSwapTo',
        args: [
            1n,
            receiverAddress,
            {
                fromToken: BigInt(fromToken.address),
                toToken: toToken.address,
                fromTokenAmount: 1_000_000n,
                minReturnAmount: 1_900_000_000_000_000_000n,
                deadLine: BigInt(Math.floor(Date.now() / 1000) + 3_600),
            },
            [],
        ],
    });
}

function createSignData(overrides: Record<string, unknown> = {}) {
    return {
        domain: {
            name: 'OKX Intent Swap',
            version: 'v1.0.0',
            chainId: 1,
            verifyingContract: '0x25ed72c3f671b626810a6db597dcfd50f215a423',
        },
        types: {
            EIP712Domain: [
                { name: 'name', type: 'string' },
                { name: 'version', type: 'string' },
                { name: 'chainId', type: 'uint256' },
                { name: 'verifyingContract', type: 'address' },
            ],
            Order: [
                { name: 'fromTokenAddress', type: 'address' },
                { name: 'toTokenAddress', type: 'address' },
                { name: 'owner', type: 'address' },
                { name: 'receiver', type: 'address' },
                { name: 'fromTokenAmount', type: 'uint256' },
                { name: 'toTokenAmount', type: 'uint256' },
                { name: 'validTo', type: 'uint32' },
                { name: 'appData', type: 'bytes32' },
                { name: 'swapMode', type: 'bytes32' },
                { name: 'partiallyFillable', type: 'bool' },
                { name: 'commissionInfos', type: 'CommissionInfo[]' },
            ],
            CommissionInfo: [
                { name: 'feePercent', type: 'uint256' },
                { name: 'referrerWalletAddress', type: 'address' },
                { name: 'flag', type: 'uint256' },
            ],
        },
        primaryType: 'Order',
        message: {
            fromTokenAddress: fromToken.address,
            toTokenAddress: toToken.address,
            owner: walletAddress,
            receiver: receiverAddress,
            fromTokenAmount: '1000000',
            toTokenAmount: '1950000000000000000',
            validTo: Math.floor(Date.now() / 1000) + 170,
            appData: `0x${'0'.repeat(64)}`,
            swapMode: `0x${'1'.repeat(64)}`,
            partiallyFillable: false,
            commissionInfos: approvedCommissionInfos.map((commissionInfo) => ({ ...commissionInfo })),
            ...overrides,
        },
    };
}

function createQuote(overrides: Partial<StockQuote> = {}): StockQuote {
    return {
        fromToken,
        toToken,
        fromAmount: '1',
        toAmount: '2',
        rate: 2,
        minReceived: '1.9',
        rawFromAmount: '1000000',
        rawToAmount: '2000000000000000000',
        rawMinReceived: '1900000000000000000',
        receiverAddress,
        ...overrides,
    };
}

function createSerializedSolanaTransaction() {
    const transactionBytes = new Uint8Array(136);
    transactionBytes[0] = 1;
    transactionBytes[65] = 128;
    transactionBytes[66] = 1;
    transactionBytes[69] = 1;
    return bs58.encode(transactionBytes);
}

function createEndpoint() {
    return {
        getStockQuote: vi.fn(),
        createStockOrder: vi.fn(),
    } as unknown as SwapEndpoint;
}

type HookResult = ReturnType<typeof useSwapExecuteCore>;
let currentResult: HookResult | undefined;
let root: Root;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

interface HarnessProps extends ReturnType<typeof createCallbacks> {
    overrides?: Partial<Parameters<typeof useSwapExecuteCore>[0]>;
}

function Harness({ onSuccess, onStepChange, onFromAmountChange, overrides }: HarnessProps) {
    currentResult = useSwapExecuteCore({
        fromToken,
        toToken,
        fromAmount: '1',
        fromChainId: 1,
        walletAddress,
        slippage: 0.5,
        toChainId: 1,
        recipientAddress: receiverAddress,
        isPrivyReady: true,
        accessPath: SwapAccessPath.WalletGUI,
        onStepChange,
        onFromAmountChange,
        onSuccess,
        ...overrides,
    });
    return null;
}

function QuoteHarness() {
    useSwapQuoteCore({
        fromToken,
        toToken,
        fromAmount: '1',
        fromChainId: 1,
        walletAddress,
        slippage: 0.5,
        toChainId: 1,
        recipientAddress: receiverAddress,
    });
    return null;
}

function createCallbacks() {
    return {
        onSuccess: vi.fn().mockResolvedValue(undefined),
        onStepChange: vi.fn(),
        onFromAmountChange: vi.fn(),
    };
}

async function renderHook(
    callbacks: ReturnType<typeof createCallbacks>,
    overrides?: Partial<Parameters<typeof useSwapExecuteCore>[0]>,
) {
    await act(async () => {
        root.render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Harness, { ...callbacks, overrides }),
            ),
        );
    });
}

async function execute(reviewedQuote: StockQuote | null = createQuote()) {
    await act(async () => {
        await currentResult?.execute(reviewedQuote);
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.loadAndActivate({ locale: 'en', messages: {} });
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.clearAllMocks();
    mocks.walletRequest.mockResolvedValue('0xsigned');
    mocks.sendTransaction.mockResolvedValue('0xhash');
    mocks.estimateSwapGas.mockResolvedValue(21_000n);
    mocks.switchSolanaConnection.mockResolvedValue(undefined);
    mocks.signAndBroadcastSolanaTransaction.mockResolvedValue('solana-hash');
    mocks.solanaWallets.length = 0;
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
    queryClient.clear();
    currentResult = undefined;
    mocks.endpoint = null;
});

describe('getStockSwapQuoteQueryKey', () => {
    it('uses the receiver as part of the quote cache identity', () => {
        const params = {
            fromToken,
            toToken,
            amount: '1',
            slippagePercent: 0.5,
            walletAddress,
        };

        expect(
            getStockSwapQuoteQueryKey({
                ...params,
                recipientAddress: receiverAddress,
            }),
        ).not.toEqual(
            getStockSwapQuoteQueryKey({
                ...params,
                recipientAddress: '0x5555555555555555555555555555555555555555',
            }),
        );
    });
});

describe('useSwapQuoteCore stock quote', () => {
    it('requests a display quote for the selected receiver', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(createQuote());
        mocks.endpoint = endpoint;

        await act(async () => {
            root.render(createElement(QueryClientProvider, { client: queryClient }, createElement(QuoteHarness)));
        });

        await vi.waitFor(() => {
            expect(endpoint.getStockQuote).toHaveBeenCalledWith(
                expect.objectContaining({
                    userWalletAddress: walletAddress,
                    swapReceiverAddress: receiverAddress,
                }),
            );
        });
    });
});

describe('useSwapExecuteCore stock execution', () => {
    it('approves, fetches a fresh quote, signs once, and submits an intent without sending an EVM transaction', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote({ mode: 'INTENT', quoteId: 'quote-1', signData: createSignData() });
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({ routerResult: quote, orderUid: 'order-1' });
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await execute();

        expect(mocks.executeEvmApproval).toHaveBeenCalledOnce();
        expect(endpoint.getStockQuote).toHaveBeenCalledOnce();
        expect(endpoint.getStockQuote).toHaveBeenCalledWith(
            expect.objectContaining({
                userWalletAddress: walletAddress,
                swapReceiverAddress: receiverAddress,
            }),
        );
        expect(mocks.walletRequest).toHaveBeenCalledOnce();
        expect(endpoint.createStockOrder).toHaveBeenCalledOnce();
        expect(endpoint.createStockOrder).toHaveBeenCalledWith(expect.objectContaining({ autoSlippage: false }));
        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(mocks.waitForEthereumTransaction).not.toHaveBeenCalled();
        expect(callbacks.onFromAmountChange).toHaveBeenCalledWith('');
        expect(callbacks.onSuccess).toHaveBeenCalledWith(
            expect.objectContaining({ hash: 'order-1', isIntent: true }),
            expect.any(Object),
        );
        expect(mocks.executeEvmApproval.mock.invocationCallOrder[0]).toBeLessThan(
            vi.mocked(endpoint.getStockQuote).mock.invocationCallOrder[0],
        );
        expect(vi.mocked(endpoint.getStockQuote).mock.invocationCallOrder[0]).toBeLessThan(
            mocks.walletRequest.mock.invocationCallOrder[0],
        );
    });

    it('sends and confirms the classic stock transaction path', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            tx: {
                to: '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183',
                from: walletAddress,
                data: createClassicCalldata(),
                value: '0',
                minReceiveAmount: quote.rawMinReceived,
                gas: '21000',
                gasPrice: '999999999999999999999',
            },
        });
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await execute();

        expect(mocks.walletRequest).not.toHaveBeenCalled();
        expect(mocks.sendTransaction).toHaveBeenCalledOnce();
        expect(mocks.sendTransaction.mock.calls[0]?.[1]).not.toHaveProperty('gasPrice');
        expect(mocks.waitForEthereumTransaction).toHaveBeenCalledWith(expect.anything(), 1, '0xhash');
        expect(callbacks.onSuccess).toHaveBeenCalledWith(
            expect.objectContaining({ hash: '0xhash', isIntent: false }),
            expect.any(Object),
        );
    });

    it('keeps the amount, refreshes once, and does not repeat the signature when order creation reports expiry', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote({ mode: 'INTENT', quoteId: 'quote-1', signData: createSignData() });
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockRejectedValue(new Error('Quote Expired'));
        mocks.endpoint = endpoint;
        queryClient.setQueryData(
            getStockSwapQuoteQueryKey({
                fromToken,
                toToken,
                amount: '1',
                slippagePercent: 0.5,
                walletAddress,
                recipientAddress: receiverAddress,
            }),
            quote,
        );
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await execute();

        expect(mocks.walletRequest).toHaveBeenCalledOnce();
        expect(endpoint.createStockOrder).toHaveBeenCalledOnce();
        expect(endpoint.getStockQuote).toHaveBeenCalledTimes(2);
        expect(endpoint.getStockQuote).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ swapReceiverAddress: receiverAddress }),
        );
        expect(callbacks.onFromAmountChange).not.toHaveBeenCalled();
        expect(callbacks.onStepChange).toHaveBeenLastCalledWith('input');
        expect(currentResult?.executionError?.code).toBe(SwapExecutionErrorCode.QuoteExpired);
    });

    it('rejects an expired sign payload before opening the wallet and refreshes the display quote once', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote({
            mode: 'INTENT',
            quoteId: 'quote-1',
            signData: createSignData({ validTo: 1 }),
        });
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await execute();

        expect(mocks.walletRequest).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
        expect(endpoint.getStockQuote).toHaveBeenCalledTimes(2);
        expect(callbacks.onFromAmountChange).not.toHaveBeenCalled();
        expect(currentResult?.executionError?.code).toBe(SwapExecutionErrorCode.QuoteExpired);
    });

    it('surfaces a wallet rejection without submitting or clearing the amount', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote({ mode: 'INTENT', quoteId: 'quote-1', signData: createSignData() });
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        mocks.walletRequest.mockRejectedValue(new Error('User rejected request'));
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await execute();

        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
        expect(callbacks.onFromAmountChange).not.toHaveBeenCalled();
        expect(currentResult?.executionError?.code).toBe(SwapExecutionErrorCode.UserRejected);
    });

    it('asks for another review when the fresh intent minimum falls below the reviewed minimum', async () => {
        const endpoint = createEndpoint();
        const reviewedQuote = createQuote();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(
            createQuote({
                mode: 'INTENT',
                quoteId: 'quote-worse',
                signData: createSignData({ toTokenAmount: '1800000000000000000' }),
                minReceived: '1.8',
                rawMinReceived: '1800000000000000000',
            }),
        );
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await execute(reviewedQuote);

        expect(mocks.walletRequest).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
        expect(currentResult?.executionError?.code).toBe(SwapExecutionErrorCode.QuoteChanged);
        expect(callbacks.onFromAmountChange).not.toHaveBeenCalled();
    });

    it('creates, signs, and confirms a Solana stock transaction', async () => {
        const endpoint = createEndpoint();
        mocks.endpoint = endpoint;
        const solanaWalletAddress = '11111111111111111111111111111111';
        const solanaReceiverAddress = 'Vote111111111111111111111111111111111111111';
        const solFromToken: SwapToken = {
            address: 'So11111111111111111111111111111111111111112',
            symbol: 'SOL',
            name: 'Solana',
            decimals: 9,
            chainId: 501,
        };
        const solToToken: SwapToken = {
            address: 'AAPL111111111111111111111111111111111111111',
            symbol: 'AAPLx',
            name: 'Apple',
            decimals: 6,
            chainId: 501,
            isStockToken: true,
        };
        const reviewedQuote = createQuote({
            fromToken: solFromToken,
            toToken: solToToken,
            rawFromAmount: '1000000000',
            rawToAmount: '2000000',
            rawMinReceived: '1900000',
            receiverAddress: solanaReceiverAddress,
        });
        const transactionData = createSerializedSolanaTransaction();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(reviewedQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: reviewedQuote,
            tx: {
                to: '11111111111111111111111111111111',
                data: transactionData,
                value: '0',
                minReceiveAmount: reviewedQuote.rawMinReceived,
            },
        });
        mocks.solanaWallets.push({
            address: solanaWalletAddress,
            name: 'Privy',
            connected: true,
            connection: {
                connectorId: PRIVY_CONNECTOR_ID,
                accounts: [{ address: solanaWalletAddress }],
            },
        });
        const getSignatureStatuses = vi.spyOn(web3.Connection.prototype, 'getSignatureStatuses').mockResolvedValue({
            context: { slot: 1 },
            value: [{ slot: 1, confirmations: 1, err: null, confirmationStatus: 'confirmed' }],
        });
        const callbacks = createCallbacks();
        await renderHook(callbacks, {
            fromToken: solFromToken,
            toToken: solToToken,
            fromChainId: 501,
            toChainId: 501,
            walletAddress: solanaWalletAddress,
            recipientAddress: solanaReceiverAddress,
        });

        await execute(reviewedQuote);

        expect(endpoint.getStockQuote).toHaveBeenCalledOnce();
        expect(endpoint.createStockOrder).toHaveBeenCalledOnce();
        expect(mocks.executeEvmApproval).not.toHaveBeenCalled();
        expect(mocks.walletRequest).not.toHaveBeenCalled();
        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(mocks.switchSolanaConnection).toHaveBeenCalledOnce();
        expect(mocks.signAndBroadcastSolanaTransaction).toHaveBeenCalledWith(
            expect.any(Object),
            expect.any(web3.VersionedTransaction),
        );
        expect(callbacks.onFromAmountChange).toHaveBeenCalledWith('');
        expect(callbacks.onSuccess).toHaveBeenCalledWith(
            expect.objectContaining({ hash: 'solana-hash', isSolana: true, isCrossChain: false }),
            expect.any(Object),
        );
        expect(currentResult?.error).toBeNull();
        getSignatureStatuses.mockRestore();
    });

    it('waits for token classification before starting execution', async () => {
        const endpoint = createEndpoint();
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks, { areTokenKindsResolved: false });

        await execute();

        expect(callbacks.onStepChange).not.toHaveBeenCalled();
        expect(endpoint.getStockQuote).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
        expect(mocks.executeEvmApproval).not.toHaveBeenCalled();
        expect(mocks.walletRequest).not.toHaveBeenCalled();
        expect(callbacks.onSuccess).not.toHaveBeenCalled();
        expect(currentResult?.error).toBe('Token classification is still loading');
    });
});
