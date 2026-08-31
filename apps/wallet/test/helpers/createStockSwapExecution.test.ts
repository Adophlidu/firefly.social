import { encodeFunctionData, parseAbi } from 'viem';
import { describe, expect, it, vi } from 'vitest';

import { createStockSwapExecution } from '../../src/helpers/swap/createStockSwapExecution.js';
import type { SwapEndpoint } from '../../src/providers/swap/swapEndpoint.js';
import type { StockIntentSignData, StockQuote, SwapTransaction } from '../../src/providers/swap/types.js';

const walletAddress = '0x1111111111111111111111111111111111111111';
const receiverAddress = '0x2222222222222222222222222222222222222222';
const fromTokenAddress = '0x3333333333333333333333333333333333333333';
const toTokenAddress = '0x4444444444444444444444444444444444444444';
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

const fromToken = {
    address: fromTokenAddress,
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    chainId: 1,
};
const toToken = {
    address: toTokenAddress,
    symbol: 'AAPLx',
    name: 'Apple',
    decimals: 18,
    chainId: 1,
    isStockToken: true,
};
const quote: StockQuote = {
    fromToken,
    toToken,
    fromAmount: '1',
    toAmount: '2',
    rate: 2,
    minReceived: '1.9',
    rawFromAmount: '1000000',
    rawToAmount: '2000000000000000000',
    rawMinReceived: '1900000000000000000',
    receiverAddress: walletAddress,
};
const receiverQuote: StockQuote = { ...quote, receiverAddress };
const solanaWalletAddress = '11111111111111111111111111111111';
const solFromToken = {
    ...fromToken,
    address: 'So11111111111111111111111111111111111111112',
    symbol: 'SOL',
    name: 'Solana',
    decimals: 9,
    chainId: 501,
};
const solToToken = {
    ...toToken,
    address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    decimals: 6,
    chainId: 501,
};
const solQuote: StockQuote = {
    ...quote,
    fromToken: solFromToken,
    toToken: solToToken,
    rawFromAmount: '1000000000',
    rawToAmount: '2000000',
    rawMinReceived: '1900000',
    receiverAddress: solanaWalletAddress,
};
const solTransaction: SwapTransaction = {
    to: '11111111111111111111111111111111',
    data: 'serialized-solana-transaction',
    value: '0',
    minReceiveAmount: solQuote.rawMinReceived,
};
const classicRouterAbi = parseAbi([
    'function dagSwapTo(uint256 orderId, address receiver, (uint256 fromToken, address toToken, uint256 fromTokenAmount, uint256 minReturnAmount, uint256 deadLine) baseRequest, (address[] mixAdapters, address[] assetTo, uint256[] rawData, bytes[] extraData, uint256 fromToken)[] batches)',
]);

interface ClassicCalldataOverrides {
    receiver?: string;
    fromToken?: string;
    toToken?: string;
    fromTokenAmount?: string;
    minReturnAmount?: string;
    deadline?: number;
}

function createClassicCalldata(overrides: ClassicCalldataOverrides = {}) {
    return encodeFunctionData({
        abi: classicRouterAbi,
        functionName: 'dagSwapTo',
        args: [
            1n,
            (overrides.receiver ?? walletAddress) as `0x${string}`,
            {
                fromToken: BigInt(overrides.fromToken ?? fromToken.address),
                toToken: (overrides.toToken ?? toToken.address) as `0x${string}`,
                fromTokenAmount: BigInt(overrides.fromTokenAmount ?? quote.rawFromAmount!),
                minReturnAmount: BigInt(overrides.minReturnAmount ?? quote.rawMinReceived!),
                deadLine: BigInt(overrides.deadline ?? Math.floor(Date.now() / 1000) + 3_600),
            },
            [],
        ],
    });
}

function createClassicTransaction(overrides: Partial<SwapTransaction> = {}): SwapTransaction {
    return {
        to: '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183',
        from: walletAddress,
        data: createClassicCalldata(),
        value: '0',
        minReceiveAmount: quote.rawMinReceived,
        ...overrides,
    };
}

function createSignData(overrides: Record<string, unknown> = {}): StockIntentSignData {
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
            fromTokenAddress,
            toTokenAddress,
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

function createEndpoint() {
    return {
        getStockQuote: vi.fn(),
        createStockOrder: vi.fn(),
    } as unknown as SwapEndpoint;
}

describe('createStockSwapExecution', () => {
    it('returns a classic transaction without requesting a signature', async () => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            tx: createClassicTransaction({ gas: '21000', gasPrice: '999999999999999999999' }),
        });

        const execution = await createStockSwapExecution({
            endpoint,
            fromToken,
            toToken,
            amount: '1',
            chainId: 1,
            walletAddress,
            reviewedQuote: quote,
            autoSlippage: true,
            slippagePercent: '0.5',
            signIntent,
        });
        expect(execution).toMatchObject({
            kind: 'transaction',
            tx: { to: '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183' },
        });
        expect(execution.kind).toBe('transaction');
        if (execution.kind === 'transaction') {
            expect(execution.tx).not.toHaveProperty('gas');
            expect(execution.tx).not.toHaveProperty('gasPrice');
        }
        expect(signIntent).not.toHaveBeenCalled();
    });

    it.each([
        [1, '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183'],
        [1, '0x8feab81d36e7576107d5de0758c1b839be31b4f6'],
        [56, '0x62cceF0b4545166f721cAa9fEe13c1d3767E27dc'],
        [56, '0x5994814f2c4040b863a0125a45de152a8c2a4dec'],
        [42161, '0x7CF6b330b437E9fb432B1400DE17B03357Cf049A'],
        [42161, '0x09f94b5fc68e227c323a6fbae3bd98c97fd8c849'],
        [4663, '0xE58b3089dF6667fBf99b75595a1671BaF6797D6d'],
        [4663, '0x6e2a35a7ad683cf634d91492d73bb7ff774c6919'],
    ])('accepts a trusted classic router on chain %i', async (chainId, router) => {
        const endpoint = createEndpoint();
        const chainFromToken = { ...fromToken, chainId };
        const chainToToken = { ...toToken, chainId };
        const chainQuote = {
            ...quote,
            fromToken: chainFromToken,
            toToken: chainToToken,
        };
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(chainQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: chainQuote,
            tx: createClassicTransaction({ to: router }),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: chainFromToken,
                toToken: chainToToken,
                amount: '1',
                chainId,
                walletAddress,
                reviewedQuote: chainQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).resolves.toMatchObject({ kind: 'transaction', tx: { to: router } });
    });

    it('rejects a fresh intent minimum below the reviewed minimum before signing or ordering', async () => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...quote,
            mode: 'INTENT',
            quoteId: 'quote-worse',
            signData: createSignData({ toTokenAmount: '1800000000000000000' }),
            minReceived: '1.8',
            rawMinReceived: '1800000000000000000',
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Quote changed — review again');
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('rejects a reviewed quote for a different receiver before refreshing or signing', async () => {
        const endpoint = createEndpoint();

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: quote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Reviewed stock quote receiver does not match the swap');
        expect(endpoint.getStockQuote).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('returns a Solana transaction without requesting an intent signature', async () => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(solQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: solQuote,
            tx: { ...solTransaction, gas: '999999' },
        });

        const execution = await createStockSwapExecution({
            endpoint,
            fromToken: solFromToken,
            toToken: solToToken,
            amount: '1',
            chainId: 501,
            walletAddress: solanaWalletAddress,
            reviewedQuote: solQuote,
            autoSlippage: false,
            slippagePercent: '0.5',
            signIntent,
        });

        expect(execution).toMatchObject({
            kind: 'transaction',
            tx: { data: 'serialized-solana-transaction' },
        });
        if (execution.kind === 'transaction') expect(execution.tx).not.toHaveProperty('gas');
        expect(endpoint.getStockQuote).toHaveBeenCalledOnce();
        expect(endpoint.createStockOrder).toHaveBeenCalledOnce();
        expect(signIntent).not.toHaveBeenCalled();
    });

    it('rejects a Solana order whose minimum output is below the reviewed quote', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(solQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: { ...solQuote, rawMinReceived: '1899999' },
            tx: { ...solTransaction, minReceiveAmount: '1899999' },
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: solFromToken,
                toToken: solToToken,
                amount: '1',
                chainId: 501,
                walletAddress: solanaWalletAddress,
                reviewedQuote: solQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Stock swap result minimum output does not match the quote');
    });

    it('rejects an unsupported Solana intent before signing or ordering', async () => {
        const endpoint = createEndpoint();
        const solIntentQuote = {
            ...solQuote,
            mode: 'INTENT',
            quoteId: 'solana-intent',
            signData: {},
        };
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(solIntentQuote);

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: solFromToken,
                toToken: solToToken,
                amount: '1',
                chainId: 501,
                walletAddress: solanaWalletAddress,
                reviewedQuote: solIntentQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Stock intent is not supported on Solana');
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it.each([
        ['token', { fromToken: { ...fromToken, address: '0x5555555555555555555555555555555555555555' } }],
        ['chain', { fromToken: { ...fromToken, chainId: 56 } }],
        ['decimals', { fromToken: { ...fromToken, decimals: 18 } }],
        ['amount', { rawFromAmount: '999999' }],
    ])('rejects a classic result with a mismatched %s before sending', async (_field, resultOverrides) => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: { ...quote, ...resultOverrides },
            tx: createClassicTransaction(),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow(/Stock quote/);
    });

    it.each([
        [
            'sender',
            {
                from: '0x5555555555555555555555555555555555555555',
                value: '0',
            },
        ],
        ['missing sender', { from: undefined }],
        ['ERC-20 value', { value: '1' }],
        ['calldata', { data: '0xnot-hex', value: '0' }],
    ])('rejects a classic transaction with a mismatched %s', async (_field, txOverrides) => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            tx: createClassicTransaction(txOverrides),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow(/stock swap transaction/i);
    });

    it('rejects an untrusted classic router before returning a transaction for signing', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            tx: createClassicTransaction({ to: '0x5555555555555555555555555555555555555555' }),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Untrusted stock swap router');
    });

    it.each([
        [
            'result output',
            {
                ...quote,
                rawToAmount: '1899999999999999999',
                rawMinReceived: '1800000000000000000',
            },
            {},
            'Stock swap output is below the reviewed minimum',
        ],
        [
            'transaction minimum output',
            quote,
            { minReceiveAmount: '1899999999999999999' },
            'Stock swap transaction minimum output does not match the quote',
        ],
        [
            'missing transaction minimum output',
            quote,
            { minReceiveAmount: undefined },
            'Invalid stock swap transaction minimum output',
        ],
    ])('rejects a classic transaction with a mismatched %s', async (_field, resultQuote, txOverrides, error) => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: resultQuote,
            tx: createClassicTransaction(txOverrides),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow(error);
    });

    it.each([
        ['receiver', { receiver: '0x5555555555555555555555555555555555555555' }],
        ['from token', { fromToken: '0x5555555555555555555555555555555555555555' }],
        ['to token', { toToken: '0x5555555555555555555555555555555555555555' }],
        ['sell amount', { fromTokenAmount: '999999' }],
        ['minimum output', { minReturnAmount: '1900000000000000001' }],
        ['expired deadline', { deadline: 1 }],
        // Deadline is captured at test-data construction while the implementation
        // re-reads Date.now() at check time, so exceed the 2h TTL by minutes, not
        // seconds — a 1s margin races the clock on slow CI runners.
        ['excessive deadline', { deadline: Math.floor(Date.now() / 1000) + 7_800 }],
    ])('rejects a classic calldata with a mismatched %s', async (_field, calldataOverrides) => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            tx: createClassicTransaction({ data: createClassicCalldata(calldataOverrides) }),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow(/stock swap calldata/i);
    });

    it('requires the classic native transaction value to equal the exact sell amount', async () => {
        const endpoint = createEndpoint();
        const nativeFromToken = {
            ...fromToken,
            address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
            symbol: 'BNB',
            decimals: 18,
            chainId: 56,
        };
        const bscToToken = { ...toToken, chainId: 56 };
        const nativeQuote = {
            ...quote,
            fromToken: nativeFromToken,
            toToken: bscToToken,
            rawFromAmount: '1000000000000000000',
        };
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(nativeQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: nativeQuote,
            tx: createClassicTransaction({
                to: '0x62cceF0b4545166f721cAa9fEe13c1d3767E27dc',
                value: '999999999999999999',
                data: createClassicCalldata({
                    fromToken: nativeFromToken.address,
                    toToken: bscToToken.address,
                    fromTokenAmount: nativeQuote.rawFromAmount,
                }),
            }),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: nativeFromToken,
                toToken: bscToToken,
                amount: '1',
                chainId: 56,
                walletAddress,
                reviewedQuote: nativeQuote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Stock swap transaction value does not match the swap');
    });

    it('signs the exact intent quote and returns the order UID without a transaction', async () => {
        const endpoint = createEndpoint();
        const signData = createSignData();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...quote,
            mode: 'INTENT',
            quoteId: 'quote-1',
            signData,
        });
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            orderUid: 'order-1',
        });
        const signIntent = vi.fn().mockResolvedValue('0xsigned');

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: receiverQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).resolves.toEqual({ kind: 'intent', orderUid: 'order-1', quote });
        expect(endpoint.getStockQuote).toHaveBeenCalledWith(
            expect.objectContaining({
                userWalletAddress: walletAddress,
                swapReceiverAddress: receiverAddress,
            }),
        );
        expect(signIntent).toHaveBeenCalledWith(signData);
        expect(endpoint.createStockOrder).toHaveBeenCalledWith(
            expect.objectContaining({
                autoSlippage: false,
                swapReceiverAddress: receiverAddress,
                signature: '0xsigned',
                quoteId: 'quote-1',
                signData,
            }),
        );
    });

    it('binds an intent to the native sentinel returned for a selected native asset', async () => {
        const endpoint = createEndpoint();
        const nativeFromToken = {
            ...fromToken,
            address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
            symbol: 'ETH',
            decimals: 18,
        };
        const nativeQuote = {
            ...quote,
            fromToken: nativeFromToken,
            fromAmount: '1',
            rawFromAmount: '1000000000000000000',
            mode: 'INTENT',
            quoteId: 'quote-native',
            receiverAddress,
            signData: createSignData({
                fromTokenAddress: nativeFromToken.address,
                fromTokenAmount: '1000000000000000000',
            }),
        };
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(nativeQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({ routerResult: nativeQuote, orderUid: 'order-native' });
        const signIntent = vi.fn().mockResolvedValue('0xsigned');

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: nativeFromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: nativeQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).resolves.toMatchObject({ kind: 'intent', orderUid: 'order-native' });
        expect(signIntent).toHaveBeenCalledOnce();
    });

    it.each([
        ['wrapper', '0x5555555555555555555555555555555555555555', 'WETH'],
        ['different native alias', '0x0000000000000000000000000000000000000000', 'ETH'],
    ])('rejects a %s returned for a selected native asset before signing', async (_case, address, symbol) => {
        const endpoint = createEndpoint();
        const nativeFromToken = {
            ...fromToken,
            address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
            symbol: 'ETH',
            decimals: 18,
        };
        const quotedFromToken = {
            ...nativeFromToken,
            address,
            symbol,
        };
        const nativeReviewedQuote = {
            ...quote,
            fromToken: nativeFromToken,
            fromAmount: '1',
            rawFromAmount: '1000000000000000000',
            receiverAddress,
        };
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...quote,
            fromToken: quotedFromToken,
            fromAmount: '1',
            rawFromAmount: '1000000000000000000',
            mode: 'INTENT',
            quoteId: 'quote-native',
            signData: createSignData({
                fromTokenAddress: quotedFromToken.address,
                fromTokenAmount: '1000000000000000000',
            }),
        });
        const signIntent = vi.fn();

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: nativeFromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: nativeReviewedQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Stock quote token does not match the swap');
        expect(signIntent).not.toHaveBeenCalled();
    });

    it.each([
        ['chain', createSignData(), { chainId: 10 }],
        ['owner', createSignData({ owner: '0x5555555555555555555555555555555555555555' }), {}],
        ['receiver', createSignData({ receiver: '0x5555555555555555555555555555555555555555' }), {}],
        ['from token', createSignData({ fromTokenAddress: '0x5555555555555555555555555555555555555555' }), {}],
        ['to token', createSignData({ toTokenAddress: '0x5555555555555555555555555555555555555555' }), {}],
        ['sell amount', createSignData({ fromTokenAmount: '999999' }), {}],
        ['minimum buy amount', createSignData({ toTokenAmount: '1899999999999999999' }), {}],
        ['quoted buy amount', createSignData({ toTokenAmount: '2000000000000000001' }), {}],
        ['expiry', createSignData({ validTo: 1 }), {}],
    ])('rejects a mismatched %s before opening the wallet signature prompt', async (_field, signData, overrides) => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...quote,
            mode: 'INTENT',
            quoteId: 'quote-1',
            signData,
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: receiverQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
                ...overrides,
            }),
        ).rejects.toThrow();
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it.each([
        [
            'response token',
            {
                fromToken: { ...fromToken, address: '0x5555555555555555555555555555555555555555' },
            },
        ],
        ['response chain', { fromToken: { ...fromToken, chainId: 56 } }],
        ['response decimals', { fromToken: { ...fromToken, decimals: 18 } }],
        ['response amount', { rawFromAmount: '999999' }],
    ])('rejects a mismatched quote %s before signing', async (_field, quoteOverrides) => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...quote,
            ...quoteOverrides,
            mode: 'INTENT',
            quoteId: 'quote-1',
            signData: createSignData(),
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: receiverQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow();
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('rejects a sign payload whose typed order omits validated fields', async () => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...quote,
            mode: 'INTENT',
            quoteId: 'quote-1',
            signData: {
                ...createSignData(),
                types: { ...createSignData().types, Order: [{ name: 'owner', type: 'address' }] },
            },
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: receiverQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Invalid stock intent Order schema');
        expect(signIntent).not.toHaveBeenCalled();
    });

    it('keeps the user input recoverable when the signed quote expires before order creation', async () => {
        const endpoint = createEndpoint();
        const signData = createSignData();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...quote,
            mode: 'INTENT',
            quoteId: 'quote-1',
            signData,
        });
        vi.mocked(endpoint.createStockOrder).mockRejectedValue(new Error('Quote Expired'));
        const signIntent = vi.fn().mockResolvedValue('0xsigned');

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                reviewedQuote: receiverQuote,
                autoSlippage: false,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Quote Expired');
        expect(signIntent).toHaveBeenCalledOnce();
        expect(endpoint.createStockOrder).toHaveBeenCalledOnce();
    });

    it('fails before order creation when an intent quote is incomplete', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({ ...quote, mode: 'INTENT' });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Invalid stock intent quote');
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('does not accept an empty transaction without an order UID', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({ routerResult: quote });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                reviewedQuote: quote,
                autoSlippage: true,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Invalid stock swap transaction data');
    });
});
