import type { NetworkType, SwapFromPage } from '@dimensiondev/enums';

export interface SwapToken {
    address: string;
    symbol: string;
    name: string;
    decimals: number;
    chainId: number;
    logoURI?: string;
    balance?: string;
    usdValue?: number;
    price?: number;
    networkType?: NetworkType;
    isRiskToken?: boolean;
    isStockToken?: boolean;
    rwaChainId?: number;
    stockCode?: string;
    issuer?: string;
    issuerLogoURI?: string;
    volume24h?: string;
    marketCapUsd?: string;
    priceChange24h?: string;
}

export interface SupportedChain {
    chainId: number;
    chainName: string;
    networkType?: NetworkType;
    logoUrl?: string;
    nativeToken?: string;
    isStockSwap?: boolean;
}

export type StockIntentSignData = string | Record<string, unknown>;

export interface SwapTransaction {
    to: string;
    data: string;
    value: string;
    from?: string;
    minReceiveAmount?: string;
    gas?: string;
    gasPrice?: string;
}

export interface SwapQuote {
    fromToken: SwapToken;
    toToken: SwapToken;
    fromAmount: string;
    toAmount: string;
    rate: number;
    priceImpact?: string;
    minReceived?: string;
    gasEstimate?: string;
    gasUsd?: number;
    platformFeeUsd?: number;
    platformFeePercent?: number;
    tx?: SwapTransaction;
    routerAddress?: string;
}

export interface StockQuote extends SwapQuote {
    mode?: string;
    quoteId?: string;
    signData?: StockIntentSignData;
    rawFromAmount?: string;
    rawToAmount?: string;
    rawMinReceived?: string;
}

export interface CrossChainQuote {
    fromToken: SwapToken;
    toToken: SwapToken;
    fromAmount: string;
    toAmount: string;
    rate: number;
    minReceived?: string;
    gasUsd?: number;
    platformFeeUsd?: number;
    estimatedTime?: number;
    bridgeProvider?: string;
    tx?: {
        to: string;
        data: string;
        value: string;
        gas?: string;
        gasPrice?: string;
    };
}

export interface ApproveTransaction {
    to?: string;
    data: string;
    value?: string;
    gasLimit?: string;
    gasPrice?: string;
    dexContractAddress?: string;
}

export interface StockSwapResult {
    routerResult: StockQuote;
    tx?: SwapTransaction;
    orderUid?: string;
}

export interface SwapApiResponse<T> {
    code: number;
    data?: T;
    error?: string[];
    message?: string;
}

export interface GetQuoteParams {
    fromTokenAddress: string;
    toTokenAddress: string;
    amount: string;
    fromChainId: number;
    fromDecimals: number;
    toChainId?: number;
    slippage?: string;
    userWalletAddress?: string;
}

export interface GetSwapParams {
    fromTokenAddress: string;
    toTokenAddress: string;
    amount: string;
    fromChainId: number;
    fromDecimals: number;
    toChainId?: number;
    slippage?: string;
    userWalletAddress: string;
    swapReceiverAddress?: string;
}

export interface GetStockQuoteParams {
    fromTokenAddress: string;
    toTokenAddress: string;
    amount: string;
    chainId: number;
    fromDecimals: number;
    userWalletAddress: string;
    swapReceiverAddress?: string;
    slippagePercent?: string;
}

export interface GetStockApproveTransactionParams {
    chainId: number;
    tokenContractAddress: string;
    approveAmount: string;
}

export interface GetStockSwapParams extends GetStockQuoteParams {
    autoSlippage: boolean;
    signature?: string;
    quoteId?: string;
    signData?: StockIntentSignData;
}

export interface GetCrossChainQuoteParams {
    fromTokenAddress: string;
    toTokenAddress: string;
    amount: string;
    fromChainId: number;
    toChainId: number;
    fromDecimals: number;
    slippage?: string;
    userWalletAddress: string;
    recipientWalletAddress?: string;
}

export interface GetCrossChainBuildTxParams {
    fromTokenAddress: string;
    toTokenAddress: string;
    amount: string;
    fromChainId: number;
    toChainId: number;
    fromDecimals: number;
    slippage?: string;
    userWalletAddress: string;
    recipientWalletAddress?: string;
}

export interface CrossChainBuildTxResponse {
    fromTokenAmount: string;
    toTokenAmount: string;
    minimumReceive: string;
    /** Relay request id of a cross-chain quote; absent for same-chain and non-Relay routes. */
    requestId?: string;
    tx: {
        data: string;
        from: string;
        to: string;
        value: string;
        gas?: string;
        gasPrice?: string;
    };
}

/** `GET /v1/swap/status`: settlement status of a Relay bridge request. */
export interface RelayBridgeStatus {
    status: string;
    /** Origin-chain transactions Relay linked to the request. */
    inTxHashes?: string[];
    /** Destination-chain fill transactions. */
    txHashes?: string[];
    originChainId?: number;
    destinationChainId?: number;
    refundFailReason?: string;
}

export interface SearchTokenParams {
    keyword: string;
    chain?: string;
    isFilterStock?: boolean;
}

export const enum StockFilter {
    All = 0,
    ExcludeStock = 1,
    StockOnly = 2,
}

export interface RecentTokenParams {
    chains?: string;
    size?: number;
    cursor?: string;
    stockFilter?: StockFilter;
}

export interface RecentToken {
    chain_id: number;
    address?: string;
    logo?: string;
    symbol?: string;
    name: string;
    price?: string;
    price_change_24h?: string;
    market_cap_usd?: string;
    decimal: number;
    timestamp: number;
    is_stock_token?: boolean;
}

export interface RecentTokenResponse {
    list: RecentToken[];
    cursor?: string;
}

export interface GetRwaTokensParams {
    page?: number;
    size?: number;
    chainId?: number;
}

export interface SearchRwaTokensParams extends GetRwaTokensParams {
    query: string;
}

export interface GetSameStockTokensParams {
    chainId: number;
    address: string;
}

export interface UploadSwapParams {
    chain_id: number;
    hash: string;
    is_bridge: boolean;
    is_copy?: boolean;
    is_free_gas?: boolean;
    is_intent?: boolean;
    comment?: string;
    /** Copy-trade attribution: the copied tx hash and its owner address. */
    target_hash?: string;
    target_owner_address?: string;
    target_account_id?: string;
}

export interface GetSwapDetailParams {
    chain_id: number;
    hash: string;
    is_bridge: boolean;
    is_intent?: boolean;
}

export interface SwapDetail {
    chain_id?: number;
    hash?: string;
    tx_status?: string;
    is_intent?: boolean;
    intent_status?: number;
}

export interface SelectTokenSearch {
    from: SwapFromPage;
    side?: 'pay' | 'receive';
    /** Transfer page only: which sub-account's token list to show (predictions is whitelist-filtered). */
    account?: 'tokens' | 'predictions';
    /**
     * Transfer page only: the pair and the anchor echoed back to `/transfer` after
     * a pick or a cancel, so the roundtrip does not reset them (`transferTo`
     * omitted = To still unchosen).
     */
    transferFrom?: TransferSearchAccount;
    transferTo?: TransferSearchAccount;
    anchor?: 'cards';
    /** Transfer page only: list EVM tokens only (the destination cannot take a Solana token). */
    evmOnly?: boolean;
}

/** The `/transfer` accounts, as the select-token search echoes them. */
type TransferSearchAccount = 'tokens' | 'predictions' | 'perps' | 'cards';
