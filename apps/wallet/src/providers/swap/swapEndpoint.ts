import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { normalizeSolChainId } from '@dimensiondev/web3/chains/normalizeSolChainId';
import { leftShift, rightShift } from '@dimensiondev/web3/numbers';
import BigNumber from 'bignumber.js';
import urlcat from 'urlcat';

import { getStockIntentCommissionPercent } from '#/helpers/swap/signStockIntent.js';
import { Fetch } from '#/lib/Fetch.js';
import { normalizeSwapToken } from '#/providers/swap/normalizeSwapToken.js';
import type {
    ApproveTransaction,
    CrossChainBuildTxResponse,
    CrossChainQuote,
    GetCrossChainBuildTxParams,
    GetCrossChainQuoteParams,
    GetQuoteParams,
    GetRwaTokensParams,
    GetSameStockTokensParams,
    GetStockApproveTransactionParams,
    GetStockQuoteParams,
    GetStockSwapParams,
    GetSwapDetailParams,
    GetSwapParams,
    RecentToken,
    RecentTokenParams,
    RecentTokenResponse,
    RelayBridgeStatus,
    SearchRwaTokensParams,
    SearchTokenParams,
    StockIntentSignData,
    StockQuote,
    StockSwapResult,
    SupportedChain,
    SwapApiResponse,
    SwapDetail,
    SwapQuote,
    SwapToken,
    SwapTransaction,
    UploadSwapParams,
} from '#/providers/swap/types.js';

// Raw OKX token shape from the backend (via OKX API)
interface RawOkxToken {
    tokenContractAddress: string;
    tokenSymbol: string;
    tokenName?: string;
    decimal: string;
    tokenUnitPrice?: string;
    tokenLogoUrl?: string;
    isStockToken?: boolean;
}

// Raw quote response shape from backend (inner data array element)
interface RawQuoteData {
    chainId?: string;
    fromToken: RawOkxToken;
    toToken: RawOkxToken;
    fromTokenAmount: string;
    toTokenAmount: string;
    tradeFee?: string;
    estimateGasFee?: string;
    priceImpactPercentage?: string;
    priceImpactPercent?: string;
    platformFee?: string;
    mode?: string;
    quoteId?: string;
    signData?: StockIntentSignData;
}

// Raw swap response shape from backend (inner data array element)
interface RawSwapData {
    routerResult: RawQuoteData & {
        dexRouterList?: unknown[];
    };
    tx: {
        to: string;
        data: string;
        value: string;
        gas?: string;
        gasPrice?: string;
    };
}

// Raw cross-chain quote response from backend
interface RawCrossChainQuoteData {
    fromTokenAmount?: string;
    toTokenAmount?: string;
    fromToken?: {
        chainId?: string;
        tokenContractAddress?: string;
        tokenSymbol?: string;
        tokenName?: string;
        logo?: string;
        decimal?: string;
        tokenUnitPrice?: string;
    };
    toToken?: {
        chainId?: string;
        tokenContractAddress?: string;
        tokenSymbol?: string;
        tokenName?: string;
        logo?: string;
        decimal?: string;
        tokenUnitPrice?: string;
    };
    estimateGasFee?: string;
    tradeFee?: string;
    platformFee?: string;
    tx?: {
        from?: string;
        to?: string;
        gasPrice?: string;
        gas?: string;
        value?: string;
        data?: string;
        minReceiveAmount?: string;
    };
    requestId?: string | null;
}

// Inner response from the swap service (before TransformInterceptor wrapping)
interface InnerSwapResponse<T> {
    code: string;
    data?: T[];
    msg: string;
}

type FlexibleCodeResponse<T> = Omit<SwapApiResponse<T>, 'code'> & {
    code: number | string;
};

// Raw supported chain shape from the backend
interface RawSupportedChain {
    chainId: string;
    chainName: string;
    chainLogo: string;
    isStockSwap?: boolean;
}

interface RawTokenListItem {
    tokenSymbol: string;
    tokenName: string;
    tokenLogoUrl?: string;
    tokenContractAddress: string;
    decimals: string;
    chainIndex: string;
    tokenPrice?: string;
    tokenPriceChange24h?: string;
    marketCapUsd?: string;
    isStockToken?: boolean;
    is_stock_token?: boolean;
    isRWAToken?: boolean;
    rwaChainId?: number;
}

interface RawRwaToken {
    id: number;
    chain_index?: string;
    chain_id: number;
    token_contract_address: string;
    token_symbol?: string;
    token_name?: string;
    decimal?: string;
    issuer?: string;
    logo_url?: string;
    issue_logo_url?: string;
    price?: string;
    price_change_24h?: string;
    market_cap?: string;
    volume_24h?: string;
    token_to_asset_ratio?: string;
    stock_code?: string;
}

interface RawRwaTokenList {
    list: RawRwaToken[];
}

interface RawStockSwapData {
    routerResult: RawQuoteData;
    tx?: Partial<SwapTransaction>;
    orderUid?: string;
}

interface RawTrendingToken {
    token_price?: string;
    price_change?: {
        m5?: string;
        m15?: string;
        m30?: string;
        h1?: string;
        h6?: string;
        h24?: string;
    };
    market_cap_usd?: string;
    token_symbol?: string;
    token_name?: string;
    token_icon?: string;
    token_address?: string;
    token_decimal?: number;
    chain_id_num?: number;
}

function mapRawTokenToSwapToken(raw: RawOkxToken, chainId: number): SwapToken {
    return normalizeSwapToken({
        address: raw.tokenContractAddress,
        symbol: raw.tokenSymbol,
        name: raw.tokenName ?? raw.tokenSymbol,
        decimals: parseTokenDecimals(raw.decimal),
        chainId,
        logoURI: raw.tokenLogoUrl,
        price: parseOptionalNumber(raw.tokenUnitPrice),
        isStockToken: raw.isStockToken,
    });
}

interface RawTokenAsset {
    chainIndex: string;
    tokenAddress: string;
    address: string; // wallet address that holds this token
    symbol: string;
    name: string;
    decimals: string;
    balance: string;
    tokenPrice?: string;
    tokenLogoUrl?: string;
    isRiskToken?: boolean;
    isStockToken?: boolean;
    hide?: boolean;
}

function parseTokenDecimals(value: string | number | undefined): number {
    const decimals = typeof value === 'number' ? value : Number.parseInt(value ?? '', 10);
    return Number.isInteger(decimals) && decimals >= 0 ? decimals : 18;
}

function parseOptionalNumber(value: string | undefined): number | undefined {
    if (!value) return undefined;
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : undefined;
}

function isSuccessfulResponseCode(code: number | string | undefined): boolean {
    return code === 0 || code === '0';
}

// Firefly DB rows key Solana as 101 (solana.id), not the OKX-facing 501 the swap UI uses.
function toBackendDbChainId(chainId: number): number {
    return isSolanaChain(chainId) ? 101 : chainId;
}

function mapRawTokenListItem(token: RawTokenListItem): SwapToken {
    return normalizeSwapToken({
        address: token.tokenContractAddress,
        symbol: token.tokenSymbol,
        name: token.tokenName,
        decimals: parseTokenDecimals(token.decimals),
        chainId: normalizeSolChainId(Number.parseInt(token.chainIndex, 10)),
        logoURI: token.tokenLogoUrl,
        price: parseOptionalNumber(token.tokenPrice),
        marketCapUsd: token.marketCapUsd,
        priceChange24h: token.tokenPriceChange24h,
        isStockToken: token.isStockToken ?? token.is_stock_token ?? token.isRWAToken,
        rwaChainId: token.rwaChainId,
    });
}

function mapRawRwaToken(token: RawRwaToken): SwapToken {
    return normalizeSwapToken({
        address: token.token_contract_address,
        symbol: token.token_symbol ?? '',
        name: token.token_name ?? token.token_symbol ?? '',
        decimals: parseTokenDecimals(token.decimal),
        chainId: normalizeSolChainId(Number.parseInt(token.chain_index ?? String(token.chain_id), 10)),
        logoURI: token.logo_url,
        price: parseOptionalNumber(token.price),
        isStockToken: true,
        rwaChainId: token.chain_id,
        stockCode: token.stock_code,
        issuer: token.issuer,
        issuerLogoURI: token.issue_logo_url,
        volume24h: token.volume_24h,
        marketCapUsd: token.market_cap,
        priceChange24h: token.price_change_24h,
    });
}

function getStockIntentMinimumToAmount(raw: RawQuoteData): string | undefined {
    if (raw.mode?.toUpperCase() !== 'INTENT') return undefined;

    let signData: unknown = raw.signData;
    try {
        if (typeof signData === 'string') signData = JSON.parse(signData);
    } catch {
        throw new Error('Invalid stock intent quote');
    }

    if (!signData || typeof signData !== 'object' || Array.isArray(signData)) {
        throw new Error('Invalid stock intent quote');
    }

    const message = Reflect.get(signData, 'message');
    const toTokenAmount =
        message && typeof message === 'object' && !Array.isArray(message)
            ? Reflect.get(message, 'toTokenAmount')
            : undefined;
    if (typeof toTokenAmount !== 'string' || !/^\d+$/.test(toTokenAmount)) {
        throw new Error('Invalid stock intent quote');
    }
    return toTokenAmount;
}

function mapRawStockQuote(raw: RawQuoteData, chainId: number, slippagePercent = '1'): StockQuote {
    const fromDecimals = parseTokenDecimals(raw.fromToken.decimal);
    const toDecimals = parseTokenDecimals(raw.toToken.decimal);
    const rawToAmount = new BigNumber(raw.toTokenAmount);
    const intentMinimumToAmount = getStockIntentMinimumToAmount(raw);
    const intentMinimum = intentMinimumToAmount ? new BigNumber(intentMinimumToAmount) : undefined;
    if (!rawToAmount.isInteger() || (intentMinimum && (!intentMinimum.isInteger() || intentMinimum.gt(rawToAmount)))) {
        throw new Error('Invalid stock quote output amount');
    }
    const fromAmount = leftShift(raw.fromTokenAmount, fromDecimals).toFixed();
    const toAmount = leftShift(raw.toTokenAmount, toDecimals).toFixed();
    const fromAmountNumber = Number.parseFloat(fromAmount);
    const toAmountNumber = Number.parseFloat(toAmount);
    const slippage = Number.parseFloat(slippagePercent);
    const rawMinReceived =
        intentMinimumToAmount ??
        (Number.isFinite(slippage)
            ? rawToAmount
                  .multipliedBy(new BigNumber(1).minus(new BigNumber(slippage).dividedBy(100)))
                  .integerValue(BigNumber.ROUND_DOWN)
                  .toFixed(0)
            : undefined);
    const minReceived = rawMinReceived
        ? leftShift(rawMinReceived, toDecimals).toFixed(Math.min(toDecimals, 8), BigNumber.ROUND_DOWN)
        : undefined;

    return {
        fromToken: mapRawTokenToSwapToken(raw.fromToken, chainId),
        toToken: mapRawTokenToSwapToken(raw.toToken, chainId),
        fromAmount,
        toAmount,
        rate: fromAmountNumber > 0 ? toAmountNumber / fromAmountNumber : 0,
        priceImpact: raw.priceImpactPercentage ?? raw.priceImpactPercent,
        minReceived,
        gasEstimate: raw.estimateGasFee,
        gasUsd: parseOptionalNumber(raw.tradeFee),
        platformFeeUsd: parseOptionalNumber(raw.platformFee),
        platformFeePercent:
            intentMinimumToAmount !== undefined && raw.signData
                ? getStockIntentCommissionPercent(raw.signData)
                : undefined,
        mode: raw.mode,
        quoteId: raw.quoteId,
        signData: raw.signData,
        rawFromAmount: raw.fromTokenAmount,
        rawToAmount: raw.toTokenAmount,
        rawMinReceived,
    };
}

function serializeStockIntentSignData(signData: StockIntentSignData | undefined): string | undefined {
    if (!signData || typeof signData === 'string') return signData;
    return JSON.stringify(signData);
}

function getExecutableStockTransaction(tx: Partial<SwapTransaction> | undefined): SwapTransaction | undefined {
    if (!tx?.to || tx.data === undefined || tx.value === undefined) return undefined;
    return {
        to: tx.to,
        data: tx.data,
        value: tx.value,
        from: tx.from,
        minReceiveAmount: tx.minReceiveAmount,
        gas: tx.gas,
        gasPrice: tx.gasPrice,
    };
}

function applyStockTransactionMinimum(quote: StockQuote, tx: SwapTransaction | undefined): StockQuote {
    if (!tx?.minReceiveAmount) return quote;
    if (!/^\d+$/.test(tx.minReceiveAmount)) throw new Error('Invalid stock swap transaction minimum output');

    return {
        ...quote,
        rawMinReceived: tx.minReceiveAmount,
        minReceived: leftShift(tx.minReceiveAmount, quote.toToken.decimals).toFixed(
            Math.min(quote.toToken.decimals, 8),
            BigNumber.ROUND_DOWN,
        ),
    };
}

export class SwapEndpoint extends Fetch {
    // API returns: { code: 0, data: { code: "0", data: [{ chainId: "1", chainName, chainLogo }] } }
    async getSupportedChains(): Promise<SupportedChain[]> {
        const result = await this.get<SwapApiResponse<InnerSwapResponse<RawSupportedChain>>>(
            '/swap/dex/aggregator/supported/chain',
        );

        if (!result.ok || result.data.code !== 0) {
            return [];
        }

        const rawChains = result.data.data?.data ?? [];

        return rawChains.map((chain) => ({
            chainId: Number.parseInt(chain.chainId, 10),
            chainName: chain.chainName,
            logoUrl: chain.chainLogo,
            isStockSwap: chain.isStockSwap,
        }));
    }

    async getRwaTokens(
        params: GetRwaTokensParams = {},
        options: { throwOnError?: boolean } = {},
    ): Promise<SwapToken[]> {
        const url = urlcat('/v1/token/rwa', {
            page: params.page ?? 1,
            size: params.size ?? 20,
            chain_id: params.chainId === undefined ? undefined : toBackendDbChainId(params.chainId),
        });
        const result = await this.get<SwapApiResponse<RawRwaTokenList>>(url);
        if (!result.ok || result.data.code !== 0) {
            if (options.throwOnError) {
                throw new Error(result.data.message ?? result.data.error?.[0] ?? 'Failed to load tokenized stocks');
            }
            return [];
        }
        return (result.data.data?.list ?? []).map(mapRawRwaToken);
    }

    async searchRwaTokens(
        params: SearchRwaTokensParams,
        options: { throwOnError?: boolean } = {},
    ): Promise<SwapToken[]> {
        const url = urlcat('/v1/token/rwa/search', {
            query: params.query,
            page: params.page ?? 1,
            size: params.size ?? 20,
            chain_id: params.chainId === undefined ? undefined : toBackendDbChainId(params.chainId),
        });
        const result = await this.get<SwapApiResponse<RawRwaTokenList>>(url);
        if (!result.ok || result.data.code !== 0) {
            if (options.throwOnError) {
                throw new Error(result.data.message ?? result.data.error?.[0] ?? 'Failed to search tokenized stocks');
            }
            return [];
        }
        return (result.data.data?.list ?? []).map(mapRawRwaToken);
    }

    async getSameStockTokens(
        params: GetSameStockTokensParams,
        options: { throwOnError?: boolean } = {},
    ): Promise<SwapToken[]> {
        const url = urlcat('/v1/token/rwa/tokens', {
            chain_id: toBackendDbChainId(params.chainId),
            address: params.address,
        });
        const result = await this.get<SwapApiResponse<RawRwaTokenList>>(url);
        if (!result.ok || result.data.code !== 0) {
            if (options.throwOnError) {
                throw new Error(result.data.message ?? result.data.error?.[0] ?? 'Failed to load related stocks');
            }
            return [];
        }
        return (result.data.data?.list ?? []).map(mapRawRwaToken);
    }

    async getAllTokens(chainId: number): Promise<SwapToken[]> {
        const url = urlcat('/swap/dex/aggregator/all-tokens', { chainId: normalizeSolChainId(chainId) });
        const result = await this.get<SwapApiResponse<InnerSwapResponse<RawTokenListItem>>>(url);
        if (!result.ok || result.data.code !== 0 || result.data.data?.code !== '0') return [];
        return (result.data.data.data ?? []).map(mapRawTokenListItem);
    }

    // Backend response is double-wrapped: TransformInterceptor { code: 0, data: SwapService { code: "0", data: [...] } }
    async getSwapQuote(params: GetQuoteParams): Promise<SwapQuote | null> {
        // Convert user decimal amount to smallest units (e.g., 0.1 ETH → 100000000000000000)
        const amountInSmallest = rightShift(params.amount, params.fromDecimals).toFixed(0, BigNumber.ROUND_DOWN);
        const url = urlcat('/swap/dex/aggregator/quote', {
            fromTokenAddress: params.fromTokenAddress,
            toTokenAddress: params.toTokenAddress,
            amount: amountInSmallest,
            chainId: params.fromChainId,
            slippage: params.slippage ?? '1',
            userWalletAddress: params.userWalletAddress,
        });
        const result = await this.get<SwapApiResponse<InnerSwapResponse<RawQuoteData>>>(url);
        if (!result.ok || result.data.code !== 0) {
            return null;
        }
        const inner = result.data.data;
        if (inner?.code !== '0' || !inner.data?.length) {
            return null;
        }
        const raw = inner.data[0];
        const chainId = params.fromChainId;
        const fromDecimals = Number.parseInt(raw.fromToken.decimal, 10) || 18;
        const toDecimals = Number.parseInt(raw.toToken.decimal, 10) || 18;
        // Convert amounts from smallest units back to decimal
        const fromAmountDecimal = leftShift(raw.fromTokenAmount, fromDecimals).toFixed();
        const toAmountDecimal = leftShift(raw.toTokenAmount, toDecimals).toFixed();
        const fromAmountNum = Number.parseFloat(fromAmountDecimal);
        const toAmountNum = Number.parseFloat(toAmountDecimal);
        // Calculate min received based on slippage
        const slippagePercent = Number.parseFloat(params.slippage ?? '1');
        const minReceived = (toAmountNum * (1 - slippagePercent / 100)).toFixed(Math.min(toDecimals, 8));
        return {
            fromToken: mapRawTokenToSwapToken(raw.fromToken, chainId),
            toToken: mapRawTokenToSwapToken(raw.toToken, chainId),
            fromAmount: fromAmountDecimal,
            toAmount: toAmountDecimal,
            rate: fromAmountNum > 0 ? toAmountNum / fromAmountNum : 0,
            priceImpact: raw.priceImpactPercentage ?? raw.priceImpactPercent,
            gasEstimate: raw.estimateGasFee,
            gasUsd: raw.tradeFee ? Number.parseFloat(raw.tradeFee) : undefined,
            platformFeeUsd: parseOptionalNumber(raw.platformFee),
            minReceived,
        };
    }

    async getStockQuote(params: GetStockQuoteParams): Promise<StockQuote | null> {
        const amountInSmallest = rightShift(params.amount, params.fromDecimals).toFixed(0, BigNumber.ROUND_DOWN);
        const url = urlcat('/swap/dex/stock/quote', {
            chainId: toBackendDbChainId(params.chainId),
            amount: amountInSmallest,
            fromTokenAddress: params.fromTokenAddress,
            toTokenAddress: params.toTokenAddress,
            userWalletAddress: params.userWalletAddress,
            swapReceiverAddress: params.swapReceiverAddress,
            slippagePercent: params.slippagePercent,
        });
        const result = await this.get<SwapApiResponse<InnerSwapResponse<RawQuoteData>>>(url);
        const response = result.data as SwapApiResponse<InnerSwapResponse<RawQuoteData>> | undefined;
        if (!result.ok || response?.code !== 0) {
            throw new Error(response?.message ?? response?.error?.[0] ?? 'Failed to get stock quote');
        }
        const inner = response.data;
        if (inner?.code !== '0') throw new Error(inner?.msg || 'Failed to get stock quote');
        if (!inner.data?.length) return null;
        return mapRawStockQuote(inner.data[0], normalizeSolChainId(params.chainId), params.slippagePercent);
    }

    async getStockApproveTransaction(params: GetStockApproveTransactionParams): Promise<ApproveTransaction | null> {
        const url = urlcat('/swap/dex/stock/approve-transaction', {
            chainId: toBackendDbChainId(params.chainId),
            tokenContractAddress: params.tokenContractAddress,
            approveAmount: params.approveAmount,
        });
        const result = await this.get<SwapApiResponse<InnerSwapResponse<ApproveTransaction>>>(url);
        const response = result.data as SwapApiResponse<InnerSwapResponse<ApproveTransaction>> | undefined;
        if (!result.ok || response?.code !== 0) {
            throw new Error(response?.message ?? response?.error?.[0] ?? 'Failed to create token approval');
        }
        const inner = response.data;
        if (inner?.code !== '0') throw new Error(inner?.msg || 'Failed to create token approval');
        if (!inner.data?.length) return null;
        return inner.data[0];
    }

    async createStockOrder(params: GetStockSwapParams): Promise<StockSwapResult | null> {
        const amountInSmallest = rightShift(params.amount, params.fromDecimals).toFixed(0, BigNumber.ROUND_DOWN);
        const url = urlcat('/swap/dex/stock/swap', {
            chainId: toBackendDbChainId(params.chainId),
            amount: amountInSmallest,
            fromTokenAddress: params.fromTokenAddress,
            toTokenAddress: params.toTokenAddress,
            autoSlippage: params.autoSlippage,
            slippage: params.slippagePercent,
            userWalletAddress: params.userWalletAddress,
            swapReceiverAddress: params.swapReceiverAddress,
            signature: params.signature,
            quoteId: params.quoteId,
            signData: serializeStockIntentSignData(params.signData),
        });
        const result = await this.get<SwapApiResponse<InnerSwapResponse<RawStockSwapData>>>(url);
        const response = result.data as SwapApiResponse<InnerSwapResponse<RawStockSwapData>> | undefined;
        if (!result.ok || response?.code !== 0) {
            throw new Error(response?.message ?? response?.error?.[0] ?? 'Failed to create stock swap order');
        }
        const inner = response.data;
        if (inner?.code !== '0') throw new Error(inner?.msg || 'Failed to create stock swap order');
        if (!inner.data?.length) return null;

        const raw = inner.data[0];
        const tx = getExecutableStockTransaction(raw.tx);
        const rawRouterResult =
            params.quoteId && params.signData
                ? { ...raw.routerResult, mode: 'INTENT', signData: params.signData }
                : raw.routerResult;
        const routerResult = mapRawStockQuote(
            rawRouterResult,
            normalizeSolChainId(params.chainId),
            params.slippagePercent,
        );
        return {
            routerResult: applyStockTransactionMinimum(routerResult, tx),
            tx,
            orderUid: raw.orderUid,
        };
    }

    // Execute swap - get transaction data
    // Backend response is double-wrapped: TransformInterceptor { code: 0, data: SwapService { code: "0", data: [...] } }
    async getSwapTransaction(params: GetSwapParams): Promise<SwapQuote | null> {
        // Convert user decimal amount to smallest units
        const amountInSmallest = rightShift(params.amount, params.fromDecimals).toFixed(0, BigNumber.ROUND_DOWN);
        const url = urlcat('/swap/dex/aggregator/swap', {
            fromTokenAddress: params.fromTokenAddress,
            toTokenAddress: params.toTokenAddress,
            amount: amountInSmallest,
            chainId: params.fromChainId,
            slippage: params.slippage ?? '1',
            userWalletAddress: params.userWalletAddress,
            swapReceiverAddress: params.swapReceiverAddress || undefined,
        });
        const result = await this.get<SwapApiResponse<InnerSwapResponse<RawSwapData>>>(url);
        if (!result.ok || result.data.code !== 0) {
            return null;
        }
        const inner = result.data.data;
        if (inner?.code !== '0' || !inner.data?.length) {
            return null;
        }
        const raw = inner.data[0];
        const chainId = params.fromChainId;
        const fromDecimals = Number.parseInt(raw.routerResult.fromToken.decimal, 10) || 18;
        const toDecimals = Number.parseInt(raw.routerResult.toToken.decimal, 10) || 18;
        // Convert amounts from smallest units back to decimal
        const fromAmountDecimal = leftShift(raw.routerResult.fromTokenAmount, fromDecimals).toFixed();
        const toAmountDecimal = leftShift(raw.routerResult.toTokenAmount, toDecimals).toFixed();
        const fromAmountNum = Number.parseFloat(fromAmountDecimal);
        const toAmountNum = Number.parseFloat(toAmountDecimal);
        // Calculate min received based on slippage
        const slippagePercent = Number.parseFloat(params.slippage ?? '1');
        const minReceived = (toAmountNum * (1 - slippagePercent / 100)).toFixed(Math.min(toDecimals, 8));
        return {
            fromToken: mapRawTokenToSwapToken(raw.routerResult.fromToken, chainId),
            toToken: mapRawTokenToSwapToken(raw.routerResult.toToken, chainId),
            fromAmount: fromAmountDecimal,
            toAmount: toAmountDecimal,
            rate: fromAmountNum > 0 ? toAmountNum / fromAmountNum : 0,
            priceImpact: raw.routerResult.priceImpactPercentage ?? raw.routerResult.priceImpactPercent,
            gasEstimate: raw.routerResult.estimateGasFee,
            gasUsd: raw.routerResult.tradeFee ? Number.parseFloat(raw.routerResult.tradeFee) : undefined,
            platformFeeUsd: parseOptionalNumber(raw.routerResult.platformFee),
            tx: raw.tx,
            routerAddress: raw.tx.to,
            minReceived,
        };
    }

    // Uses POST /swap/dex/cross-chain/approve-transaction/v2 which returns the correct
    // spender address from Relay quote (unlike the swap approve endpoint)
    async getCrossChainApproveTransaction(params: GetCrossChainBuildTxParams): Promise<ApproveTransaction | null> {
        const amountInSmallest = rightShift(params.amount, params.fromDecimals).toFixed(0, BigNumber.ROUND_DOWN);
        const result = await this.post<SwapApiResponse<ApproveTransaction>>(
            '/swap/dex/cross-chain/approve-transaction/v2',
            {
                originChainId: params.fromChainId,
                destinationChainId: params.toChainId,
                originCurrency: params.fromTokenAddress,
                destinationCurrency: params.toTokenAddress,
                amount: amountInSmallest,
                slippage: params.slippage ?? '1',
                user: params.userWalletAddress,
                recipient: params.recipientWalletAddress ?? params.userWalletAddress,
            },
        );
        if (!result.ok || result.data.code !== 0 || !result.data.data) {
            return null;
        }
        return result.data.data;
    }

    async getCrossChainQuote(params: GetCrossChainQuoteParams): Promise<CrossChainQuote | null> {
        // Convert user decimal amount to smallest units (e.g., 0.1 ETH → 100000000000000000)
        const amountInSmallest = rightShift(params.amount, params.fromDecimals).toFixed(0, BigNumber.ROUND_DOWN);
        const result = await this.post<SwapApiResponse<RawCrossChainQuoteData>>('/swap/dex/cross-chain/quote', {
            originChainId: String(params.fromChainId),
            destinationChainId: String(params.toChainId),
            originCurrency: params.fromTokenAddress,
            destinationCurrency: params.toTokenAddress,
            amount: amountInSmallest,
            slippage: params.slippage ?? '1',
            user: params.userWalletAddress,
            recipient: params.recipientWalletAddress ?? params.userWalletAddress,
        });
        if (!result.ok || result.data.code !== 0 || !result.data.data) {
            return null;
        }

        const raw = result.data.data;
        const fromChainId = params.fromChainId;
        const toChainId = params.toChainId;

        // Map raw tokens to SwapToken format
        const fromToken: SwapToken = raw.fromToken
            ? normalizeSwapToken({
                  address: raw.fromToken.tokenContractAddress ?? params.fromTokenAddress,
                  symbol: raw.fromToken.tokenSymbol ?? '',
                  name: raw.fromToken.tokenName ?? raw.fromToken.tokenSymbol ?? '',
                  decimals: Number.parseInt(raw.fromToken.decimal ?? '18', 10) || 18,
                  chainId: fromChainId,
                  logoURI: raw.fromToken.logo,
                  price: raw.fromToken.tokenUnitPrice ? Number.parseFloat(raw.fromToken.tokenUnitPrice) : undefined,
              })
            : normalizeSwapToken({
                  address: params.fromTokenAddress,
                  symbol: '',
                  name: '',
                  decimals: 18,
                  chainId: fromChainId,
              });

        const toToken: SwapToken = raw.toToken
            ? normalizeSwapToken({
                  address: raw.toToken.tokenContractAddress ?? params.toTokenAddress,
                  symbol: raw.toToken.tokenSymbol ?? '',
                  name: raw.toToken.tokenName ?? raw.toToken.tokenSymbol ?? '',
                  decimals: Number.parseInt(raw.toToken.decimal ?? '18', 10) || 18,
                  chainId: toChainId,
                  logoURI: raw.toToken.logo,
                  price: raw.toToken.tokenUnitPrice ? Number.parseFloat(raw.toToken.tokenUnitPrice) : undefined,
              })
            : normalizeSwapToken({
                  address: params.toTokenAddress,
                  symbol: '',
                  name: '',
                  decimals: 18,
                  chainId: toChainId,
              });

        // Convert amounts from smallest units back to decimal
        const fromAmountDecimal = leftShift(raw.fromTokenAmount ?? '0', fromToken.decimals).toFixed();
        const toAmountDecimal = leftShift(raw.toTokenAmount ?? '0', toToken.decimals).toFixed();
        const fromAmountNum = Number.parseFloat(fromAmountDecimal);
        const toAmountNum = Number.parseFloat(toAmountDecimal);

        // Get min received from tx.minReceiveAmount or calculate from slippage
        const slippagePercent = Number.parseFloat(params.slippage ?? '1');
        const minReceived = raw.tx?.minReceiveAmount
            ? leftShift(raw.tx.minReceiveAmount, toToken.decimals).toFixed()
            : (toAmountNum * (1 - slippagePercent / 100)).toFixed(Math.min(toToken.decimals, 8));

        return {
            fromToken,
            toToken,
            fromAmount: fromAmountDecimal,
            toAmount: toAmountDecimal,
            rate: fromAmountNum > 0 ? toAmountNum / fromAmountNum : 0,
            minReceived,
            gasUsd: raw.tradeFee ? Number.parseFloat(raw.tradeFee) : undefined,
            platformFeeUsd: parseOptionalNumber(raw.platformFee),
            tx: raw.tx
                ? {
                      data: raw.tx.data ?? '',
                      to: raw.tx.to ?? '',
                      value: raw.tx.value ?? '',
                      gas: raw.tx.gas,
                      gasPrice: raw.tx.gasPrice,
                  }
                : undefined,
        };
    }

    // Build cross-chain swap transaction (uses same endpoint as quote)
    async getCrossChainBuildTx(params: GetCrossChainBuildTxParams): Promise<CrossChainBuildTxResponse | null> {
        // Convert user decimal amount to smallest units (e.g., 0.1 ETH → 100000000000000000)
        const amountInSmallest = rightShift(params.amount, params.fromDecimals).toFixed(0, BigNumber.ROUND_DOWN);
        const result = await this.post<SwapApiResponse<RawCrossChainQuoteData>>('/swap/dex/cross-chain/quote', {
            originChainId: String(params.fromChainId),
            destinationChainId: String(params.toChainId),
            originCurrency: params.fromTokenAddress,
            destinationCurrency: params.toTokenAddress,
            amount: amountInSmallest,
            slippage: params.slippage ?? '1',
            user: params.userWalletAddress,
            recipient: params.recipientWalletAddress ?? params.userWalletAddress,
        });
        if (!result.ok || result.data.code !== 0 || !result.data.data) {
            return null;
        }

        const raw = result.data.data;
        if (!raw.tx) {
            return null;
        }

        return {
            fromTokenAmount: raw.fromTokenAmount ?? '',
            toTokenAmount: raw.toTokenAmount ?? '',
            minimumReceive: raw.tx.minReceiveAmount ?? '',
            requestId: raw.requestId ?? undefined,
            tx: {
                data: raw.tx.data ?? '',
                from: raw.tx.from ?? '',
                to: raw.tx.to ?? '',
                value: raw.tx.value ?? '',
                gas: raw.tx.gas,
                gasPrice: raw.tx.gasPrice,
            },
        };
    }

    // Settlement status of a Relay bridge, by the `requestId` its quote returned
    async getRelayBridgeStatus(requestId: string): Promise<RelayBridgeStatus | null> {
        const result = await this.get<SwapApiResponse<RelayBridgeStatus>>(urlcat('/v1/swap/status', { requestId }));
        if (!result.ok || result.data.code !== 0) return null;
        return result.data.data ?? null;
    }

    // API response is double-wrapped: { code: 0, data: { code: "0", data: { tokenAssets: [...] } } }
    async getUserTokenBalances(
        walletAddress: string,
        chainIds?: number[],
        options: { throwOnError?: boolean } = {},
    ): Promise<SwapToken[]> {
        const url = urlcat('/swap/wallet/asset/muti-chain', {
            addresses: walletAddress,
            chains: chainIds?.join(','),
        });
        const result =
            await this.get<FlexibleCodeResponse<FlexibleCodeResponse<{ tokenAssets: RawTokenAsset[] }>>>(url);
        const response = result.data;
        const outer = response.data;
        if (!result.ok || !isSuccessfulResponseCode(response.code) || !isSuccessfulResponseCode(outer?.code)) {
            if (options.throwOnError) {
                throw new Error(
                    response.message ??
                        response.error?.[0] ??
                        outer?.message ??
                        outer?.error?.[0] ??
                        'Failed to load wallet balances',
                );
            }
            return [];
        }
        const rawAssets = outer?.data?.tokenAssets ?? [];

        return rawAssets.map((t) =>
            normalizeSwapToken({
                address: t.tokenAddress,
                symbol: t.symbol,
                name: t.name,
                decimals: Number.parseInt(t.decimals, 10) || 18,
                chainId: normalizeSolChainId(Number.parseInt(t.chainIndex, 10)),
                logoURI: t.tokenLogoUrl,
                balance: t.balance,
                price: t.tokenPrice ? Number.parseFloat(t.tokenPrice) : undefined,
                isRiskToken: t.isRiskToken,
                isStockToken: t.isStockToken,
            }),
        );
    }

    // API response is double-wrapped: { code: 0, data: { code: "0", data: { tokenAssets: [...] } } }
    // Each tokenAsset includes an `address` field identifying the wallet that holds the token.
    async getUserTokenBalancesMultiChain(addresses: string[], chainIds: number[]): Promise<Map<string, SwapToken[]>> {
        const url = urlcat('/swap/wallet/asset/muti-chain', {
            addresses: addresses.join(','),
            chains: chainIds.join(','),
        });
        const result = await this.get<SwapApiResponse<SwapApiResponse<{ tokenAssets: RawTokenAsset[] }>>>(url);
        const outer = resolveFireflyResponseData(result.data);
        const rawAssets = outer?.data?.tokenAssets ?? [];

        const grouped = new Map<string, SwapToken[]>();
        for (const t of rawAssets) {
            const walletAddr = t.address.toLowerCase();
            const token = normalizeSwapToken({
                address: t.tokenAddress,
                symbol: t.symbol,
                name: t.name,
                decimals: Number.parseInt(t.decimals, 10) || 18,
                chainId: normalizeSolChainId(Number.parseInt(t.chainIndex, 10)),
                logoURI: t.tokenLogoUrl,
                balance: t.balance,
                price: t.tokenPrice ? Number.parseFloat(t.tokenPrice) : undefined,
                isRiskToken: t.isRiskToken,
                isStockToken: t.isStockToken,
            });
            const list = grouped.get(walletAddr);
            if (list) {
                list.push(token);
            } else {
                grouped.set(walletAddr, [token]);
            }
        }

        return grouped;
    }

    // Search token by symbol or address
    // API response is double-wrapped: { code: 0, data: { code: "0", data: [...] } }
    // Inner data uses raw field names (tokenSymbol, tokenName, etc.) same as getAllTokens
    async searchToken(params: SearchTokenParams): Promise<SwapToken[]> {
        const url = urlcat('/swap/wallet/token/search', {
            keyword: params.keyword,
            chain: params.chain,
            is_filter_stock: params.isFilterStock ? 1 : undefined,
        });
        const result = await this.get<SwapApiResponse<InnerSwapResponse<RawTokenListItem>>>(url);

        if (!result.ok || result.data.code !== 0) {
            return [];
        }

        const rawTokens = result.data.data?.data;
        if (!Array.isArray(rawTokens)) return [];

        return rawTokens.map(mapRawTokenListItem);
    }

    async getRecentTokens(params: RecentTokenParams = {}): Promise<RecentToken[]> {
        const url = urlcat('/v1/swap/recent_token', {
            chains: params.chains,
            size: params.size ?? 20,
            cursor: params.cursor,
            is_filter_stock: params.stockFilter,
        });
        const result = await this.get<SwapApiResponse<RecentTokenResponse>>(url);

        // Gracefully handle 404 or other errors
        if (!result.ok || result.data.code !== 0) {
            return [];
        }

        const data = resolveFireflyResponseData(result.data);
        return data?.list ?? [];
    }

    async getTrendingTokens(params: { chains?: string; sort?: string; page?: number } = {}): Promise<SwapToken[]> {
        const url = urlcat('/v3/token/trending', {
            page: params.page ?? 1,
            chains: params.chains,
            sort: params.sort ?? 'h6_trending',
        });
        const result = await this.get<SwapApiResponse<RawTrendingToken[]>>(url);

        if (!result.ok || result.data.code !== 0) {
            return [];
        }

        const rawTokens = result.data.data ?? [];

        return rawTokens.map((token) =>
            normalizeSwapToken({
                address: token.token_address ?? '',
                symbol: token.token_symbol ?? '',
                name: token.token_name ?? '',
                decimals: token.token_decimal ?? 18,
                chainId: token.chain_id_num ?? 0,
                logoURI: token.token_icon,
                price: token.token_price ? Number.parseFloat(token.token_price) : undefined,
                marketCapUsd: token.market_cap_usd,
                priceChange24h: token.price_change?.h24,
            }),
        );
    }

    // Batch fetch token details
    // Used to get full token info (including logos) for default tokens
    async getTokenDetailBatch(list: Array<{ chainId: string; address: string }>): Promise<SwapToken[]> {
        const result = await this.post<SwapApiResponse<InnerSwapResponse<RawTokenListItem>>>(
            '/swap/wallet/token/token-detail-batch',
            { list },
        );

        if (!result.ok || result.data.code !== 0) {
            return [];
        }

        const rawTokens = result.data.data?.data ?? [];

        return rawTokens.map(mapRawTokenListItem);
    }

    // Upload swap transaction to backend for tx detail page
    async uploadSwap(params: UploadSwapParams): Promise<boolean> {
        const result = await this.post<SwapApiResponse<string>>('/v1/swap/upload', {
            chain_id: toBackendDbChainId(params.chain_id),
            hash: params.hash,
            is_bridge: params.is_bridge,
            is_copy: params.is_copy ?? false,
            is_free_gas: params.is_free_gas ?? false,
            comment: params.comment ?? '',
            ...(params.is_intent ? { is_intent: true } : {}),
            ...(params.target_hash ? { target_hash: params.target_hash } : {}),
            ...(params.target_owner_address ? { target_owner_address: params.target_owner_address } : {}),
            ...(params.target_account_id ? { target_account_id: params.target_account_id } : {}),
        });
        return result.ok && result.data.code === 0;
    }

    // Fetch swap detail by hash (is_realtime=true forces API lookup)
    async getSwapDetail(params: GetSwapDetailParams): Promise<SwapDetail | null> {
        const result = await this.post<SwapApiResponse<SwapDetail[]>>('/v1/swap/detail', {
            list: [{ chain_id: toBackendDbChainId(params.chain_id), hash: params.hash }],
            is_realtime: true,
            is_bridge: params.is_bridge,
            ...(params.is_intent ? { is_intent: true } : {}),
        });
        if (!result.ok || result.data.code !== 0) return null;
        return result.data.data?.[0] ?? null;
    }
}
