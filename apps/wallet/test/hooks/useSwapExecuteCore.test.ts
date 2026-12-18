/// @vitest-environment jsdom

import { web3 } from '@coral-xyz/anchor';
import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { SwapAccessPath } from '@dimensiondev/enums';
import { estimateSwapGas } from '@dimensiondev/web3/actions/estimateSwapGas';
import { i18n } from '@lingui/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import bs58 from 'bs58';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
    encodeFunctionData,
    EstimateGasExecutionError,
    ExecutionRevertedError,
    InsufficientFundsError,
    parseAbi,
} from 'viem';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TransactionStatusUncertainError } from '#/constants/error.js';
import { closeSnackbar, enqueueErrorMessage, enqueueLoadingMessage } from '#/helpers/enqueueMessage.js';
import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { RelayBridgeFailedError } from '#/helpers/swap/waitForRelayBridgeStatus.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';
import { config } from '../../src/configs/wagmiClient.js';
import { SwapExecutionErrorCode, useSwapExecuteCore } from '../../src/hooks/swap/useSwapExecuteCore.js';
import { getStockSwapQuoteQueryKey, useSwapQuoteCore } from '../../src/hooks/swap/useSwapQuoteCore.js';
import type { SwapEndpoint } from '../../src/providers/swap/swapEndpoint.js';
import type { StockQuote, SwapToken } from '../../src/providers/swap/types.js';

const mocks = vi.hoisted(() => ({
    endpoint: null as SwapEndpoint | null,
    evmConnectorId: 'privy',
    estimateGas: vi.fn().mockResolvedValue(21_000n),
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

// estimateSwapGas above is imported directly, so mocking waitForEthereumTransaction's
// own module leaves it real; the pre-flight revert detection stays exercised.
vi.mock('@dimensiondev/web3/actions/waitForEthereumTransaction', () => ({
    waitForEthereumTransaction: mocks.waitForEthereumTransaction,
}));
// The real estimateSwapGas calls wagmi's `estimateGas` action. Since web/wallet/
// web3 share one viem+wagmi instance, that action resolves to this same mock for
// both app code and the @dimensiondev/web3 dist, so estimation failures are
// injected directly through mocks.estimateGas.
vi.mock('#/configs/wagmiClient.js', () => ({
    config: { getClient: () => ({ estimateGas: mocks.estimateGas }) },
}));
vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn().mockResolvedValue(undefined) }));
vi.mock('wagmi', () => ({
    useConnections: () => [
        {
            accounts: ['0x1111111111111111111111111111111111111111'],
            connector: { id: mocks.evmConnectorId },
        },
    ],
}));
vi.mock('wagmi/actions', () => ({
    getWalletClient: vi.fn().mockResolvedValue({ request: mocks.walletRequest }),
    sendTransaction: mocks.sendTransaction,
    estimateGas: mocks.estimateGas,
}));
vi.mock('#/connectors/PrivySolanaWalletAdapter.js', () => ({ privySolanaProvider: {} }));
vi.mock('#/helpers/freeGas/tryFreeGasTransaction.js', () => ({ tryFreeGasTransaction: vi.fn() }));
vi.mock('#/helpers/resolveEvmConnector.js', () => ({
    switchEvmConnectorChain: mocks.switchEvmConnectorChain,
}));
vi.mock('#/helpers/signAndBroadcastSolanaTransaction.js', () => ({
    signAndBroadcastSolanaTransaction: mocks.signAndBroadcastSolanaTransaction,
}));
vi.mock('#/helpers/swap/executeEvmApproval.js', () => ({ executeEvmApproval: mocks.executeEvmApproval }));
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
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeAllSnackbars: vi.fn(),
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueLoadingMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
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
        getCrossChainBuildTx: vi.fn(),
        getRelayBridgeStatus: vi.fn(),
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

async function execute() {
    await act(async () => {
        await currentResult?.execute();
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
    mocks.evmConnectorId = 'privy';
    mocks.walletRequest.mockResolvedValue('0xsigned');
    mocks.sendTransaction.mockResolvedValue('0xhash');
    mocks.estimateGas.mockResolvedValue(21_000n);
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

    it('swaps the amount `execute` is called with instead of the rendered one', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote({ mode: 'INTENT', quoteId: 'quote-1', signData: createSignData() });
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({ routerResult: quote, orderUid: 'order-1' });
        mocks.endpoint = endpoint;
        await renderHook(createCallbacks());

        await act(async () => {
            await currentResult?.execute({ fromAmount: '0.25' });
        });

        expect(endpoint.getStockQuote).toHaveBeenCalledWith(expect.objectContaining({ amount: '0.25' }));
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

    it('hands the submitted transaction to onSubmitted instead of toasting "Confirming your transaction..."', async () => {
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
            },
        });
        mocks.endpoint = endpoint;
        const onSubmitted = vi.fn();
        await renderHook(createCallbacks(), { onSubmitted });

        await execute();

        expect(onSubmitted).toHaveBeenCalledOnce();
        expect(onSubmitted.mock.invocationCallOrder[0]).toBeGreaterThan(
            mocks.sendTransaction.mock.invocationCallOrder[0]!,
        );
        expect(onSubmitted.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.waitForEthereumTransaction.mock.invocationCallOrder[0]!,
        );
        expect(enqueueLoadingMessage).not.toHaveBeenCalled();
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

    it('reports a gas shortfall as a failure even when the provider says rejected', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote({ mode: 'INTENT', quoteId: 'quote-1', signData: createSignData() });
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        mocks.walletRequest.mockRejectedValue(
            new Error('Transaction rejected: insufficient funds for gas * price + value'),
        );
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await execute();

        expect(currentResult?.executionError?.code).toBe(SwapExecutionErrorCode.Failed);
        expect(enqueueErrorMessage).toHaveBeenCalled();
        expect(enqueueLoadingMessage).not.toHaveBeenCalledWith('User rejected', expect.anything());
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
        const stockQuote = createQuote({
            fromToken: solFromToken,
            toToken: solToToken,
            rawFromAmount: '1000000000',
            rawToAmount: '2000000',
            rawMinReceived: '1900000',
        });
        const transactionData = createSerializedSolanaTransaction();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(stockQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: stockQuote,
            tx: {
                to: '11111111111111111111111111111111',
                data: transactionData,
                value: '0',
                minReceiveAmount: stockQuote.rawMinReceived,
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

        await execute();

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

    it('swaps a call-time fromAmount instead of the rendered one, and the rendered one otherwise', async () => {
        const endpoint = createEndpoint();
        const quote = createQuote({ mode: 'INTENT', quoteId: 'quote-1', signData: createSignData() });
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({ routerResult: quote, orderUid: 'order-1' });
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);

        await act(async () => {
            await currentResult?.execute({ fromAmount: '0.5' });
        });
        expect(vi.mocked(endpoint.getStockQuote).mock.calls.at(-1)?.[0]).toMatchObject({ amount: '0.5' });

        await execute();
        expect(vi.mocked(endpoint.getStockQuote).mock.calls.at(-1)?.[0]).toMatchObject({ amount: '1' });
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

describe('useSwapExecuteCore pre-flight gas estimation', () => {
    const routerAddress = '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183';

    async function renderClassicSwapHook(txOverrides: Record<string, unknown> = {}) {
        const endpoint = createEndpoint();
        const quote = createQuote();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            tx: {
                to: routerAddress,
                from: walletAddress,
                data: createClassicCalldata(),
                value: '0',
                minReceiveAmount: quote.rawMinReceived,
                ...txOverrides,
            },
        });
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        await renderHook(callbacks);
        return { callbacks, endpoint };
    }

    it('aborts without broadcasting when estimation proves the swap would revert (min return not reached)', async () => {
        const { callbacks } = await renderClassicSwapHook();
        mocks.estimateGas.mockRejectedValue(
            new EstimateGasExecutionError(
                new ExecutionRevertedError({ message: 'execution reverted: Min return not reached' }),
                { to: routerAddress },
            ),
        );

        await execute();

        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(mocks.walletRequest).not.toHaveBeenCalled();
        expect(callbacks.onSuccess).not.toHaveBeenCalled();
        expect(callbacks.onFromAmountChange).not.toHaveBeenCalledWith('');
        expect(currentResult?.error).toMatch(/min return not reached/i);
        expect(currentResult?.executionError?.code).toBe(SwapExecutionErrorCode.Failed);
        expect(enqueueErrorMessage).toHaveBeenCalledWith(
            expect.stringMatching(/minimum return amount not reached/i),
            expect.objectContaining({ toastId: expect.any(String) }),
        );
    });

    it('aborts without broadcasting for other revert reasons', async () => {
        const { callbacks } = await renderClassicSwapHook();
        mocks.estimateGas.mockRejectedValue(
            new EstimateGasExecutionError(new ExecutionRevertedError({ message: 'execution reverted' }), {
                to: routerAddress,
            }),
        );

        await execute();

        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(mocks.walletRequest).not.toHaveBeenCalled();
        expect(callbacks.onSuccess).not.toHaveBeenCalled();
        expect(currentResult?.executionError?.code).toBe(SwapExecutionErrorCode.Failed);
    });

    it('proceeds with the 800k fallback for a benign estimation failure', async () => {
        const { callbacks } = await renderClassicSwapHook();
        mocks.estimateGas.mockRejectedValue(new Error('HTTP request failed'));

        await execute();

        expect(mocks.sendTransaction).toHaveBeenCalledOnce();
        expect(mocks.sendTransaction.mock.calls[0]?.[1]).toMatchObject({ gas: 960_000n });
        expect(callbacks.onSuccess).toHaveBeenCalledOnce();
    });

    it('proceeds with the fallback when estimation reports insufficient funds (non-revert node error)', async () => {
        const { callbacks } = await renderClassicSwapHook();
        mocks.estimateGas.mockRejectedValue(
            new EstimateGasExecutionError(new InsufficientFundsError(), { to: routerAddress }),
        );

        await execute();

        expect(mocks.sendTransaction).toHaveBeenCalledOnce();
        expect(mocks.sendTransaction.mock.calls[0]?.[1]).toMatchObject({ gas: 960_000n });
        expect(callbacks.onSuccess).toHaveBeenCalledOnce();
    });

    it.each([
        'execution reverted: insufficient funds for gas * price + value (balance 0x0)',
        'gas required exceeds allowance (10000000)',
    ])('proceeds with the fallback for a balance shortfall reported as an execution error (%s)', async (reason) => {
        // Alchemy wraps balance shortfalls in code-3 execution errors and OP-stack reports
        // "gas required exceeds allowance"; viem maps both to ExecutionRevertedError. A
        // sponsored (free-gas) tx would still succeed, so these must not abort the swap.
        const { callbacks } = await renderClassicSwapHook();
        mocks.estimateGas.mockRejectedValue(
            new EstimateGasExecutionError(new ExecutionRevertedError({ message: reason }), {
                to: routerAddress,
            }),
        );

        await execute();

        expect(mocks.sendTransaction).toHaveBeenCalledOnce();
        expect(mocks.sendTransaction.mock.calls[0]?.[1]).toMatchObject({ gas: 960_000n });
        expect(callbacks.onSuccess).toHaveBeenCalledOnce();
    });
});

describe('estimateSwapGas fallback gas hint', () => {
    const estimateGasParams = {
        chainId: 1,
        to: '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183',
        data: '0x' as const,
        value: 0n,
        account: walletAddress,
    };

    it('uses the quote gas hint as the fallback when it exceeds 800k', async () => {
        mocks.estimateGas.mockRejectedValue(new Error('HTTP request failed'));

        await expect(estimateSwapGas(config, estimateGasParams, { fallbackGasLimit: 900_000n })).resolves.toBe(
            1_080_000n,
        );
    });

    it('keeps the 800k fallback when the hint is under-provisioned', async () => {
        mocks.estimateGas.mockRejectedValue(new Error('HTTP request failed'));

        await expect(estimateSwapGas(config, estimateGasParams, { fallbackGasLimit: 21_000n })).resolves.toBe(960_000n);
    });

    it('caps the hinted fallback at the 2M swap gas limit', async () => {
        mocks.estimateGas.mockRejectedValue(new Error('HTTP request failed'));

        await expect(estimateSwapGas(config, estimateGasParams, { fallbackGasLimit: 3_000_000n })).resolves.toBe(
            2_000_000n,
        );
    });

    it('rethrows when estimation reverts, ignoring any hint', async () => {
        mocks.estimateGas.mockRejectedValue(
            new EstimateGasExecutionError(
                new ExecutionRevertedError({ message: 'execution reverted: Min return not reached' }),
                { to: estimateGasParams.to },
            ),
        );

        await expect(estimateSwapGas(config, estimateGasParams, { fallbackGasLimit: 3_000_000n })).rejects.toThrow(
            /min return not reached/i,
        );
    });
});

describe('useSwapExecuteCore uncertain free-gas Relay recovery and throwError handling', () => {
    const bscUsdt: SwapToken = {
        address: '0x55d398326f99059ff775485246999027b3197955',
        symbol: 'USDT',
        name: 'Tether USD',
        decimals: 18,
        chainId: 56,
    };
    const hyperliquidUsdc: SwapToken = {
        address: '0x00000000000000000000000000000000',
        symbol: 'USDC',
        name: 'USDC',
        decimals: 6,
        chainId: 1337,
    };
    const requestId = '0x1111111111111111111111111111111111111111111111111111111111111111';
    const recoveredHash = '0xabcdef0000000000000000000000000000000000000000000000000000000001';

    async function renderCrossChainDeposit(overrides?: Partial<Parameters<typeof useSwapExecuteCore>[0]>) {
        mocks.evmConnectorId = PRIVY_CONNECTOR_ID;
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getCrossChainBuildTx).mockResolvedValue({
            fromTokenAmount: '20000000000000000000',
            toTokenAmount: '19950000',
            minimumReceive: '19900000',
            requestId,
            tx: {
                from: walletAddress,
                to: bscUsdt.address,
                data: '0xa9059cbb',
                value: '0',
                gas: '100000',
            },
        });
        mocks.endpoint = endpoint;
        const callbacks = createCallbacks();
        const onSubmitted = vi.fn();
        await renderHook(callbacks, {
            fromToken: bscUsdt,
            toToken: hyperliquidUsdc,
            fromAmount: '20',
            fromChainId: 56,
            toChainId: 1337,
            recipientAddress: walletAddress,
            freeGasTxType: FreeGasTxType.TokenTransfer,
            throwError: true,
            onSubmitted,
            ...overrides,
        });
        return { callbacks, endpoint, onSubmitted };
    }

    it('recovers and completes as success when Relay already filled a timed-out free-gas deposit', async () => {
        const { callbacks, endpoint, onSubmitted } = await renderCrossChainDeposit();
        vi.mocked(tryFreeGasTransaction).mockRejectedValue(
            new TransactionStatusUncertainError('operation was aborted due to timeout'),
        );
        vi.mocked(endpoint.getRelayBridgeStatus).mockResolvedValue({
            status: 'success',
            inTxHashes: [recoveredHash],
            txHashes: ['0xdest'],
        });

        await execute();

        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(onSubmitted).toHaveBeenCalledOnce();
        expect(mocks.waitForEthereumTransaction).not.toHaveBeenCalled();
        expect(callbacks.onFromAmountChange).toHaveBeenCalledWith('');
        expect(callbacks.onSuccess).toHaveBeenCalledWith(
            expect.objectContaining({ hash: recoveredHash, chainId: 56, isCrossChain: true }),
            expect.any(Object),
        );
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
    });

    it('continues waiting for confirmation and bridge fill once Relay sees the origin hash', async () => {
        const { callbacks, endpoint, onSubmitted } = await renderCrossChainDeposit();
        vi.mocked(tryFreeGasTransaction).mockRejectedValue(
            new TransactionStatusUncertainError('operation was aborted due to timeout'),
        );
        vi.mocked(endpoint.getRelayBridgeStatus)
            .mockResolvedValueOnce({ status: 'waiting', inTxHashes: [] })
            .mockResolvedValueOnce({ status: 'pending', inTxHashes: [recoveredHash] })
            .mockResolvedValueOnce({ status: 'success', inTxHashes: [recoveredHash], txHashes: ['0xdest'] });

        await execute();

        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(onSubmitted).toHaveBeenCalledOnce();
        expect(mocks.waitForEthereumTransaction).toHaveBeenCalledWith(expect.anything(), 56, recoveredHash);
        expect(callbacks.onSuccess).toHaveBeenCalledWith(
            expect.objectContaining({ hash: recoveredHash }),
            expect.any(Object),
        );
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
    });

    it('surfaces RelayBridgeFailedError without a duplicate toast when Relay refunds a recovered deposit', async () => {
        const { callbacks, endpoint } = await renderCrossChainDeposit();
        vi.mocked(tryFreeGasTransaction).mockRejectedValue(
            new TransactionStatusUncertainError('operation was aborted due to timeout'),
        );
        vi.mocked(endpoint.getRelayBridgeStatus).mockResolvedValue({
            status: 'refund',
            inTxHashes: [recoveredHash],
        });

        let caught: unknown;
        await act(async () => {
            caught = await currentResult?.execute().catch((error: unknown) => error);
        });

        expect(caught).toBeInstanceOf(RelayBridgeFailedError);
        expect(callbacks.onSuccess).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(closeSnackbar).toHaveBeenCalledOnce();
    });

    it('rethrows TransactionStatusUncertainError without a duplicate toast when Relay never sees the deposit', async () => {
        const { callbacks, endpoint } = await renderCrossChainDeposit();
        const uncertain = new TransactionStatusUncertainError('operation was aborted due to timeout');
        vi.mocked(tryFreeGasTransaction).mockRejectedValue(uncertain);
        vi.mocked(endpoint.getRelayBridgeStatus).mockResolvedValue({
            status: 'waiting',
            inTxHashes: [],
        });

        let caught: unknown;
        await act(async () => {
            caught = await currentResult?.execute().catch((error: unknown) => error);
        });

        expect(caught).toBe(uncertain);
        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(callbacks.onSuccess).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(closeSnackbar).toHaveBeenCalledOnce();
    });
});
