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
};
const classicTransaction: SwapTransaction = {
    to: '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183',
    from: walletAddress,
    data: '0xdeadbeef',
    value: '0',
    minReceiveAmount: quote.rawMinReceived,
};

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
};
const solTransaction: SwapTransaction = {
    to: '11111111111111111111111111111111',
    data: 'serialized-solana-transaction',
    value: '0',
    minReceiveAmount: solQuote.rawMinReceived,
};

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

function createIntentQuote(signDataOverrides: Record<string, unknown> = {}): StockQuote {
    return {
        ...quote,
        mode: 'INTENT',
        quoteId: 'intent-quote',
        signData: createSignData(signDataOverrides),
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
            tx: { ...classicTransaction, gas: '21000', gasPrice: '999999999999999999999' },
        });

        const execution = await createStockSwapExecution({
            endpoint,
            fromToken,
            toToken,
            amount: '1',
            chainId: 1,
            walletAddress,
            slippagePercent: '0.5',
            signIntent,
        });
        expect(execution).toMatchObject({
            kind: 'transaction',
            tx: { to: '0x28b1Dc1a5E3699A428BC51d234DFab7C9CB2a183' },
        });
        if (execution.kind === 'transaction') {
            expect(execution.tx).not.toHaveProperty('gas');
            expect(execution.tx).not.toHaveProperty('gasPrice');
        }
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).toHaveBeenCalledWith(
            expect.objectContaining({
                autoSlippage: false,
                slippagePercent: '0.5',
                signature: undefined,
                quoteId: undefined,
                signData: undefined,
            }),
        );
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

    it('accepts a Solana order whose output drifted below the previous quote', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(solQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: { ...solQuote, rawToAmount: '1980000', rawMinReceived: '1970100' },
            tx: { ...solTransaction, minReceiveAmount: '1970100' },
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: solFromToken,
                toToken: solToToken,
                amount: '1',
                chainId: 501,
                walletAddress: solanaWalletAddress,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).resolves.toMatchObject({ kind: 'transaction', tx: { minReceiveAmount: '1970100' } });
    });

    it('rejects an unsupported Solana intent before signing or ordering', async () => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({
            ...solQuote,
            mode: 'INTENT',
            quoteId: 'solana-intent',
            signData: {},
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: solFromToken,
                toToken: solToToken,
                amount: '1',
                chainId: 501,
                walletAddress: solanaWalletAddress,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Stock intent is not supported on Solana');
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('signs an intent quote and returns the order UID', async () => {
        const endpoint = createEndpoint();
        const intentQuote = createIntentQuote();
        const signIntent = vi.fn().mockResolvedValue('0xsignature');
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(intentQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: intentQuote,
            orderUid: 'order-uid',
        });

        const execution = await createStockSwapExecution({
            endpoint,
            fromToken,
            toToken,
            amount: '1',
            chainId: 1,
            walletAddress,
            recipientAddress: receiverAddress,
            slippagePercent: '0.5',
            signIntent,
        });

        expect(execution).toMatchObject({ kind: 'intent', orderUid: 'order-uid' });
        expect(signIntent).toHaveBeenCalledWith(intentQuote.signData);
        expect(endpoint.createStockOrder).toHaveBeenCalledWith(
            expect.objectContaining({
                signature: '0xsignature',
                quoteId: 'intent-quote',
                signData: intentQuote.signData,
            }),
        );
    });

    it('rejects an intent quote whose signData owner does not match the wallet before signing', async () => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(
            createIntentQuote({ owner: '0x5555555555555555555555555555555555555555' }),
        );

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                recipientAddress: receiverAddress,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Stock intent owner does not match the swap');
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('rejects an intent quote missing quoteId or signData before signing', async () => {
        const endpoint = createEndpoint();
        const signIntent = vi.fn();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue({ ...quote, mode: 'INTENT' });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                slippagePercent: '0.5',
                signIntent,
            }),
        ).rejects.toThrow('Invalid stock intent quote');
        expect(signIntent).not.toHaveBeenCalled();
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('rejects an intent order result without an order UID', async () => {
        const endpoint = createEndpoint();
        const intentQuote = createIntentQuote();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(intentQuote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: intentQuote,
            tx: classicTransaction,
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
                slippagePercent: '0.5',
                signIntent: vi.fn().mockResolvedValue('0xsignature'),
            }),
        ).rejects.toThrow('Missing stock intent order UID');
    });

    it('rejects a classic order result carrying an unexpected order UID', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            orderUid: 'order-uid',
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Unexpected stock intent order result');
    });

    it('rejects a token whose chain does not match the selected chain before quoting', async () => {
        const endpoint = createEndpoint();

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken: { ...fromToken, chainId: 56 },
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Stock swap token chain does not match the selected chain');
        expect(endpoint.getStockQuote).not.toHaveBeenCalled();
    });

    it('rejects when no liquidity route is found', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(null);

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('No liquidity route found');
        expect(endpoint.createStockOrder).not.toHaveBeenCalled();
    });

    it('rejects an order result without transaction data', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.getStockQuote).mockResolvedValue(quote);
        vi.mocked(endpoint.createStockOrder).mockResolvedValue({
            routerResult: quote,
            tx: undefined,
        });

        await expect(
            createStockSwapExecution({
                endpoint,
                fromToken,
                toToken,
                amount: '1',
                chainId: 1,
                walletAddress,
                slippagePercent: '0.5',
                signIntent: vi.fn(),
            }),
        ).rejects.toThrow('Invalid stock swap transaction data');
    });
});
