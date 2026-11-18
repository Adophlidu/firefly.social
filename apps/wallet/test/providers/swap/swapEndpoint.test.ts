import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import { StockFilter } from '#/providers/swap/types.js';

const API_URL = 'https://api.example.com';
const fetchMock = vi.fn<typeof fetch>();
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
];

function jsonResponse(data: unknown): Response {
    return Response.json(data);
}

function nonJsonErrorResponse(): Response {
    return new Response('<html>Service unavailable</html>', { status: 503 });
}

function innerResponse<T>(data: T[], code = '0', msg = '') {
    return { code: 0, data: { code, data, msg } };
}

function getRequest(index = 0): { url: URL; init: RequestInit } {
    const [input, init] = fetchMock.mock.calls[index] as [string, RequestInit];
    return { url: new URL(input), init };
}

function createRawIntentSignData(toTokenAmount: string) {
    return {
        domain: { chainId: '0x1' },
        types: {},
        primaryType: 'Order',
        message: {
            sellAmount: '1500000',
            toTokenAmount,
            commissionInfos: approvedCommissionInfos,
        },
    };
}

const rawQuote = {
    chainId: '1',
    fromToken: {
        tokenContractAddress: '0xfrom',
        tokenSymbol: 'USDC',
        tokenName: 'USD Coin',
        decimal: '6',
    },
    toToken: {
        tokenContractAddress: '0xto',
        tokenSymbol: 'AAPL',
        tokenName: 'Apple',
        decimal: '18',
    },
    fromTokenAmount: '1500000',
    toTokenAmount: '3000000000000000000',
    tradeFee: '1.25',
    estimateGasFee: '135000',
    platformFee: '0.35',
    priceImpactPercentage: '-0.42',
    mode: 'INTENT',
    quoteId: 'quote-1',
    signData: createRawIntentSignData('2977500000000000000'),
};

describe('SwapEndpoint stock data', () => {
    let endpoint: SwapEndpoint;

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
        endpoint = new SwapEndpoint({ baseURL: API_URL });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('maps RWA metadata and keeps the API and wallet Solana chain IDs separate', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({
                code: 0,
                data: {
                    list: [
                        {
                            id: 1,
                            chain_id: 101,
                            token_contract_address: 'So111',
                            token_symbol: 'AAPLx',
                            token_name: 'Apple Tokenized Stock',
                            issuer: 'Issuer',
                            logo_url: 'https://img.example/aapl.png',
                            issue_logo_url: 'https://img.example/issuer.png',
                            price: '123.45',
                            price_change_24h: '-1.2',
                            market_cap: '1000000',
                            volume_24h: '50000',
                            stock_code: 'AAPL',
                        },
                    ],
                },
            }),
        );

        const tokens = await endpoint.getRwaTokens({ chainId: 501 });

        expect(getRequest().url.searchParams.get('chain_id')).toBe('101');
        expect(tokens).toEqual([
            expect.objectContaining({
                address: 'So111',
                chainId: 501,
                rwaChainId: 101,
                decimals: 18,
                isStockToken: true,
                stockCode: 'AAPL',
                issuer: 'Issuer',
                issuerLogoURI: 'https://img.example/issuer.png',
                volume24h: '50000',
                marketCapUsd: '1000000',
                priceChange24h: '-1.2',
            }),
        ]);
    });

    it('uses the RWA search and same-stock contracts', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ code: 0, data: { list: [] } }))
            .mockResolvedValueOnce(jsonResponse({ code: 0, data: { list: [] } }));

        await endpoint.searchRwaTokens({ query: 'Apple', chainId: 501, page: 2, size: 10 });
        await endpoint.getSameStockTokens({ chainId: 501, address: 'So111' });

        expect(getRequest(0).url.pathname).toBe('/v1/token/rwa/search');
        expect(Object.fromEntries(getRequest(0).url.searchParams)).toEqual({
            query: 'Apple',
            page: '2',
            size: '10',
            chain_id: '101',
        });
        expect(getRequest(1).url.pathname).toBe('/v1/token/rwa/tokens');
        expect(Object.fromEntries(getRequest(1).url.searchParams)).toEqual({
            chain_id: '101',
            address: 'So111',
        });
    });

    it('fetches aggregator tokens with the canonical Solana chain ID', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse(
                innerResponse([
                    {
                        tokenSymbol: 'USDC',
                        tokenName: 'USD Coin',
                        tokenContractAddress: 'SoUSDC',
                        decimals: '6',
                        chainIndex: '101',
                        isRWAToken: true,
                        rwaChainId: 101,
                    },
                ]),
            ),
        );

        const tokens = await endpoint.getAllTokens(101);

        expect(getRequest().url.pathname).toBe('/swap/dex/aggregator/all-tokens');
        expect(getRequest().url.searchParams.get('chainId')).toBe('501');
        expect(tokens[0]).toEqual(expect.objectContaining({ chainId: 501, rwaChainId: 101, isStockToken: true }));
    });

    it('maps stock capability flags and sends optional crypto stock filters', async () => {
        fetchMock
            .mockResolvedValueOnce(
                jsonResponse(
                    innerResponse([{ chainId: '1', chainName: 'Ethereum', chainLogo: 'eth.png', isStockSwap: true }]),
                ),
            )
            .mockResolvedValueOnce(
                jsonResponse(
                    innerResponse([
                        {
                            tokenSymbol: 'ETH',
                            tokenName: 'Ethereum',
                            tokenContractAddress: '0xeeee',
                            decimals: '18',
                            chainIndex: '1',
                            isStockToken: false,
                        },
                    ]),
                ),
            )
            .mockResolvedValueOnce(jsonResponse({ code: 0, data: { list: [] } }));

        const chains = await endpoint.getSupportedChains();
        const search = await endpoint.searchToken({ keyword: 'ETH', isFilterStock: true });
        await endpoint.getRecentTokens({ stockFilter: StockFilter.ExcludeStock });

        expect(chains[0]?.isStockSwap).toBe(true);
        expect(search[0]?.isStockToken).toBe(false);
        expect(getRequest(1).url.searchParams.get('is_filter_stock')).toBe('1');
        expect(getRequest(2).url.searchParams.get('is_filter_stock')).toBe('1');
    });

    it('maps wallet stock balances', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({
                code: 0,
                data: {
                    code: '0',
                    data: {
                        tokenAssets: [
                            {
                                chainIndex: '101',
                                tokenAddress: 'So111',
                                address: 'wallet',
                                symbol: 'AAPLx',
                                name: 'Apple Tokenized Stock',
                                decimals: '8',
                                balance: '2',
                                tokenPrice: '100',
                                isStockToken: true,
                            },
                        ],
                    },
                },
            }),
        );

        const tokens = await endpoint.getUserTokenBalances('wallet', [101]);

        expect(tokens[0]).toEqual(
            expect.objectContaining({ chainId: 501, isStockToken: true, balance: '2', price: 100 }),
        );
    });

    it('surfaces wallet balance failures instead of treating the wallet as empty', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({ code: 500, message: 'Wallet balances unavailable', data: { code: 0, data: {} } }),
        );

        await expect(endpoint.getUserTokenBalances('wallet', [101], { throwOnError: true })).rejects.toThrow(
            'Wallet balances unavailable',
        );
    });

    it('preserves object sign data in stock quotes and forwards slippage', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(innerResponse([rawQuote])));

        const quote = await endpoint.getStockQuote({
            chainId: 1,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '1.5',
            fromDecimals: 6,
            userWalletAddress: '0xwallet',
            swapReceiverAddress: '0xreceiver',
            slippagePercent: '0.75',
        });

        expect(Object.fromEntries(getRequest().url.searchParams)).toEqual({
            chainId: '1',
            amount: '1500000',
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            userWalletAddress: '0xwallet',
            swapReceiverAddress: '0xreceiver',
            slippagePercent: '0.75',
        });
        expect(quote).toEqual(
            expect.objectContaining({
                fromAmount: '1.5',
                toAmount: '3',
                minReceived: '2.97750000',
                rawFromAmount: '1500000',
                rawToAmount: '3000000000000000000',
                rawMinReceived: '2977500000000000000',
                gasUsd: 1.25,
                gasEstimate: '135000',
                platformFeeUsd: 0.35,
                priceImpact: '-0.42',
                mode: 'INTENT',
                quoteId: 'quote-1',
                signData: rawQuote.signData,
            }),
        );
    });

    it('preserves string sign data in stock quotes', async () => {
        const signData = JSON.stringify(rawQuote.signData);
        fetchMock.mockResolvedValueOnce(jsonResponse(innerResponse([{ ...rawQuote, signData }])));

        const quote = await endpoint.getStockQuote({
            chainId: 1,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '1.5',
            fromDecimals: 6,
            userWalletAddress: '0xwallet',
        });

        expect(quote?.signData).toBe(signData);
    });

    it('uses the signed intent output as the minimum without applying slippage twice', async () => {
        const grossOutput = '139471359811954053';
        const netOutput = '138774003012894283';
        fetchMock.mockResolvedValueOnce(
            jsonResponse(
                innerResponse([
                    {
                        ...rawQuote,
                        toToken: { ...rawQuote.toToken, tokenUnitPrice: '2000' },
                        toTokenAmount: grossOutput,
                        platformFee: undefined,
                        signData: createRawIntentSignData(netOutput),
                    },
                ]),
            ),
        );

        const quote = await endpoint.getStockQuote({
            chainId: 1,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '1.5',
            fromDecimals: 6,
            userWalletAddress: '0xwallet',
            slippagePercent: '0.5',
        });

        expect(quote).toEqual(
            expect.objectContaining({
                toAmount: '0.139471359811954053',
                rawToAmount: grossOutput,
                minReceived: '0.13877400',
                rawMinReceived: netOutput,
                platformFeeUsd: undefined,
                platformFeePercent: 0.05,
            }),
        );
    });

    it('uses the classic transaction minimum returned for a fixed reviewed slippage', async () => {
        const bscRawToAmount = '2250479186752321909';
        const bscMinimum = '2239226790818560299';
        fetchMock.mockResolvedValueOnce(
            jsonResponse(
                innerResponse([
                    {
                        routerResult: {
                            ...rawQuote,
                            chainId: '56',
                            mode: 'CLASSIC',
                            signData: undefined,
                            toTokenAmount: bscRawToAmount,
                        },
                        tx: {
                            from: '0xwallet',
                            to: '0xrouter',
                            data: '0xdata',
                            value: '0',
                            minReceiveAmount: bscMinimum,
                        },
                    },
                ]),
            ),
        );

        const result = await endpoint.createStockOrder({
            chainId: 56,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '1.5',
            fromDecimals: 6,
            userWalletAddress: '0xwallet',
            autoSlippage: false,
            slippagePercent: '0.5',
        });

        expect(getRequest().url.searchParams.get('autoSlippage')).toBe('false');
        expect(result?.tx?.minReceiveAmount).toBe(bscMinimum);
        expect(result?.routerResult.rawToAmount).toBe(bscRawToAmount);
        expect(result?.routerResult.rawMinReceived).toBe(bscMinimum);
        expect(result?.routerResult.minReceived).toBe('2.23922679');
    });

    it('rounds over-precision sell amounts down instead of increasing the trade', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse(innerResponse([rawQuote])))
            .mockResolvedValueOnce(
                jsonResponse(innerResponse([{ routerResult: rawQuote, tx: {}, orderUid: 'order-1' }])),
            );

        await endpoint.getStockQuote({
            chainId: 1,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '0.6',
            fromDecimals: 0,
            userWalletAddress: '0xwallet',
        });
        await endpoint.createStockOrder({
            chainId: 1,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '0.6',
            fromDecimals: 0,
            userWalletAddress: '0xwallet',
            autoSlippage: false,
        });

        expect(getRequest(0).url.searchParams.get('amount')).toBe('0');
        expect(getRequest(1).url.searchParams.get('amount')).toBe('0');
    });

    it('keeps the backend stock quote error message', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(innerResponse([], '500', 'Stock market is closed')));

        await expect(
            endpoint.getStockQuote({
                chainId: 1,
                fromTokenAddress: '0xfrom',
                toTokenAddress: '0xto',
                amount: '1',
                fromDecimals: 6,
                userWalletAddress: '0xwallet',
            }),
        ).rejects.toThrow('Stock market is closed');
    });

    it('can fail closed when exact RWA identity lookup errors', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({ code: 500, message: 'RWA search unavailable', data: { list: [] } }),
        );

        await expect(
            endpoint.searchRwaTokens({ query: '0xstock', chainId: 1 }, { throwOnError: true }),
        ).rejects.toThrow('RWA search unavailable');
    });

    it('surfaces RWA list failures when the selector requests an error state', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({ code: 500, message: 'RWA list unavailable', data: { list: [] } }),
        );

        await expect(endpoint.getRwaTokens({ chainId: 1 }, { throwOnError: true })).rejects.toThrow(
            'RWA list unavailable',
        );
    });

    it('surfaces same-stock failures instead of presenting an empty section', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({ code: 500, message: 'Related stocks unavailable', data: { list: [] } }),
        );

        await expect(
            endpoint.getSameStockTokens({ chainId: 1, address: '0xstock' }, { throwOnError: true }),
        ).rejects.toThrow('Related stocks unavailable');
    });

    it('creates stock approvals and serializes object sign data for intent orders', async () => {
        fetchMock
            .mockResolvedValueOnce(
                jsonResponse(innerResponse([{ data: '0xapprove', dexContractAddress: '0xspender', gasLimit: '100' }])),
            )
            .mockResolvedValueOnce(
                jsonResponse(innerResponse([{ routerResult: rawQuote, tx: {}, orderUid: 'order-1' }])),
            );

        const approve = await endpoint.getStockApproveTransaction({
            chainId: 501,
            tokenContractAddress: 'So111',
            approveAmount: '2000000',
        });
        const order = await endpoint.createStockOrder({
            chainId: 501,
            fromTokenAddress: 'So111',
            toTokenAddress: 'So222',
            amount: '2',
            fromDecimals: 6,
            userWalletAddress: 'SoWallet',
            autoSlippage: false,
            slippagePercent: '0.5',
            signature: '0xsig',
            quoteId: 'quote-1',
            signData: rawQuote.signData,
        });

        expect(approve?.dexContractAddress).toBe('0xspender');
        expect(getRequest(0).url.searchParams.get('chainId')).toBe('101');
        expect(getRequest(1).url.searchParams.get('chainId')).toBe('101');
        expect(getRequest(1).url.searchParams.get('slippage')).toBe('0.5');
        expect(getRequest(1).url.searchParams.get('signData')).toBe(JSON.stringify(rawQuote.signData));
        expect(order).toEqual(expect.objectContaining({ orderUid: 'order-1', tx: undefined }));
        expect(order?.routerResult.fromToken.chainId).toBe(501);
    });

    it('preserves stock order service errors', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(innerResponse([], '82001', 'Quote Expired')));

        await expect(
            endpoint.createStockOrder({
                chainId: 1,
                fromTokenAddress: '0xfrom',
                toTokenAddress: '0xto',
                amount: '2',
                fromDecimals: 6,
                userWalletAddress: '0xwallet',
                autoSlippage: false,
                slippagePercent: '0.5',
            }),
        ).rejects.toThrow('Quote Expired');
    });

    it('preserves stock approval service errors', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(innerResponse([], '82002', 'Trading Suspended')));

        await expect(
            endpoint.getStockApproveTransaction({
                chainId: 1,
                tokenContractAddress: '0xfrom',
                approveAmount: '2000000',
            }),
        ).rejects.toThrow('Trading Suspended');
    });

    it.each([
        {
            action: (endpoint: SwapEndpoint) =>
                endpoint.getStockQuote({
                    chainId: 1,
                    fromTokenAddress: '0xfrom',
                    toTokenAddress: '0xto',
                    amount: '1',
                    fromDecimals: 6,
                    userWalletAddress: '0xwallet',
                }),
            error: 'Failed to get stock quote',
        },
        {
            action: (endpoint: SwapEndpoint) =>
                endpoint.getStockApproveTransaction({
                    chainId: 1,
                    tokenContractAddress: '0xfrom',
                    approveAmount: '1000000',
                }),
            error: 'Failed to create token approval',
        },
        {
            action: (endpoint: SwapEndpoint) =>
                endpoint.createStockOrder({
                    chainId: 1,
                    fromTokenAddress: '0xfrom',
                    toTokenAddress: '0xto',
                    amount: '1',
                    fromDecimals: 6,
                    userWalletAddress: '0xwallet',
                    autoSlippage: false,
                    slippagePercent: '0.5',
                }),
            error: 'Failed to create stock swap order',
        },
    ])('handles non-JSON stock service errors without leaking parser failures', async ({ action, error }) => {
        fetchMock.mockResolvedValueOnce(nonJsonErrorResponse());

        await expect(action(endpoint)).rejects.toThrow(error);
    });

    it('adds the intent flag only for intent upload and detail requests', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ code: 0, data: 'ok' }))
            .mockResolvedValueOnce(
                jsonResponse({ code: 0, data: [{ chain_id: 1, hash: 'order-1', is_intent: true, intent_status: 3 }] }),
            );

        await endpoint.uploadSwap({ chain_id: 1, hash: 'hash-1', is_bridge: false });
        const detail = await endpoint.getSwapDetail({
            chain_id: 1,
            hash: 'order-1',
            is_bridge: false,
            is_intent: true,
        });

        expect(JSON.parse(getRequest(0).init.body as string)).not.toHaveProperty('is_intent');
        expect(JSON.parse(getRequest(1).init.body as string)).toEqual({
            list: [{ chain_id: 1, hash: 'order-1' }],
            is_realtime: true,
            is_bridge: false,
            is_intent: true,
        });
        expect(detail).toEqual(expect.objectContaining({ intent_status: 3, is_intent: true }));
    });

    it('uploads and polls Solana swaps with the DB chain id 101 instead of the UI 501', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ code: 0, data: 'ok' }))
            .mockResolvedValueOnce(jsonResponse({ code: 0, data: [{ chain_id: 101, hash: 'sol-hash' }] }));

        await endpoint.uploadSwap({ chain_id: 501, hash: 'sol-hash', is_bridge: false, is_copy: true });
        const detail = await endpoint.getSwapDetail({ chain_id: 501, hash: 'sol-hash', is_bridge: false });

        expect(JSON.parse(getRequest(0).init.body as string)).toMatchObject({ chain_id: 101, is_copy: true });
        expect(JSON.parse(getRequest(1).init.body as string)).toMatchObject({
            list: [{ chain_id: 101, hash: 'sol-hash' }],
        });
        expect(detail).toEqual(expect.objectContaining({ chain_id: 101 }));
    });
});

describe('SwapEndpoint slippage defaults', () => {
    let endpoint: SwapEndpoint;

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
        endpoint = new SwapEndpoint({ baseURL: API_URL });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('sends the 1% default slippage when the aggregator quote omits it', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(innerResponse([rawQuote])));

        const result = await endpoint.getSwapQuote({
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '1.5',
            fromDecimals: 6,
            fromChainId: 1,
            userWalletAddress: '0xwallet',
        });

        expect(getRequest().url.searchParams.get('slippage')).toBe('1');
        // 3 toTokens with a 1% tolerance floor the minimum at 2.97
        expect(result?.minReceived).toBe('2.97000000');
    });

    it('sends the 1% default slippage when the cross-chain quote omits it', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ code: 0, data: {} }));

        await endpoint.getCrossChainQuote({
            fromChainId: 1,
            toChainId: 56,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '1.5',
            fromDecimals: 6,
            userWalletAddress: '0xwallet',
        });

        expect(JSON.parse(getRequest().init.body as string).slippage).toBe('1');
    });

    it('computes stock quote minReceived with the 1% default when slippagePercent is omitted', async () => {
        const nonIntentQuote = { ...rawQuote, mode: 'RFQ', signData: undefined };
        fetchMock.mockResolvedValueOnce(jsonResponse(innerResponse([nonIntentQuote])));

        const result = await endpoint.getStockQuote({
            chainId: 1,
            fromTokenAddress: '0xfrom',
            toTokenAddress: '0xto',
            amount: '1.5',
            fromDecimals: 6,
            userWalletAddress: '0xwallet',
        });

        // No explicit slippage on the wire: the backend applies its own default
        expect(getRequest().url.searchParams.get('slippagePercent')).toBeNull();
        // 3 toTokens with a 1% tolerance floor the minimum at 2.97
        expect(result?.minReceived).toBe('2.97000000');
    });
});
