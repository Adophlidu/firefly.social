import type { Response, TokenAsset, WalletProfiles } from '@dimensiondev/types/firefly';
import type { Address, Hex } from 'viem';

export type GetMultiChainTokenListResponse = Response<Response<{ tokenAssets: TokenAsset[] }>>; // double layers from server response

export const enum TransactionHistoryCategory {
    TokenBridge = 'token_bridge',
    TokenReceive = 'token_receive',
    TokenSend = 'token_send',
    TokenSwap = 'token_swap',
    TokenApprove = 'token_approve',
    TokenRevoke = 'token_revoke',
    ContractInteraction = 'contract_interaction',
}

export const enum TransactionState {
    Success = 'success',
    Failed = 'fail',
}

export interface TransactionHistoryToken {
    address: string;
    symbol: string;
    name: string;
    logo: string | null;
    decimal: number;
    price: string;
}

export interface TransactionHistoryTokenApprove {
    token: TransactionHistoryToken;
    amount: string;
    spender_address: string;
}

export interface TransactionHistoryTokenAction {
    token: TransactionHistoryToken;
    amount: string;
    user_address: string;
    recipient: string;
    sender: string;
}

export interface TransactionHistoryItem {
    chain_id: number;
    hash: string;
    block_number: number;
    tx_status: TransactionState;
    project_logo: string;
    project_name: string;
    timestamp: string;
    to_address: string;
    from_address: string;
    token_sends: TransactionHistoryTokenAction[];
    token_receives: TransactionHistoryTokenAction[];
    token_approve?: TransactionHistoryTokenApprove;
    category: TransactionHistoryCategory;
}

export interface WalletHistoryTransactionsResponseData {
    list: TransactionHistoryItem[];
    cursor?: string;
}

export type WalletHistoryTransactionsResponse = Response<WalletHistoryTransactionsResponseData>;

/** Account buckets of `/v1/wallet/portfolio` (FW-8196). Amounts are decimal strings, timestamps unix seconds. */
export type PortfolioAccountType = 'total' | 'tokens' | 'predictions' | 'perps';

/** Range pills of the expanded chart (Figma 2568:21314 omitted 1Y; added per FW-8251). */
export const PORTFOLIO_RANGES = ['1D', '1W', '1M', '1Y', 'ALL'] as const;
export type PortfolioRange = (typeof PORTFOLIO_RANGES)[number];

export interface WalletPortfolioPoint {
    timestamp: number;
    value: string;
}

export interface WalletPortfolioAccount {
    usd_value: string;
    /** Current value minus the value 24h ago. */
    pnl_24h: string;
    /** Already ×100: "-0.33" means −0.33%. */
    pnl_24h_percent: string;
    trend_1d: WalletPortfolioPoint[];
    available_usd?: string;
    maint_margin_usd?: string;
    margin_ratio?: string;
}

export interface WalletPortfolioSummaryData {
    /** True when a third-party source timed out and the data comes from a ≤10min-old cache; rendered anyway. */
    is_stale: boolean;
    total_assets: WalletPortfolioAccount;
    tokens: WalletPortfolioAccount;
    predictions: WalletPortfolioAccount;
    perps: WalletPortfolioAccount;
}

export type WalletPortfolioSummaryResponse = Response<WalletPortfolioSummaryData>;

export interface WalletPortfolioChartData {
    account_type: PortfolioAccountType;
    range: PortfolioRange;
    start_timestamp: number;
    end_timestamp: number;
    pnl_amount: string;
    /** Already ×100: "5.84" means +5.84%. */
    pnl_percent: string;
    is_stale: boolean;
    points: WalletPortfolioPoint[];
}

export type WalletPortfolioChartResponse = Response<WalletPortfolioChartData>;

/**
 * Response of `/v2/wallet/profileinfo/list`. Each requested wallet maps to a record keyed by the
 * resolved on-chain address, so a Polymarket-proxy lookup (`is_polymarketProxy = true`) returns the
 * owner's social profiles keyed by the proxy address. Mirrors apps/web's `WalletProfileInfoListResponse`.
 */
export type WalletProfileInfoListResponse = Response<{
    walletAddress: Array<Record<string, WalletProfiles>>;
}>;

export type SearchTokenResponse = Response<{
    coins?: Array<{ largeLogo?: string }>;
}>;

/** Token identities returned by `/v2/token/search`. */
export interface SearchTokenInfo {
    is_stock?: boolean;
    chain_id: number;
    contract_address: string;
    name: string;
    symbol: string;
}

export type SearchTokenInfosResponse = Response<SearchTokenInfo[]>;

export interface PolymarketAccountData {
    /** MPC wallet bound to the account; auto-redeem challenges must be signed with it. */
    address: Address;
    proxyAddress: Address;
    /** Deposit wallet; "" on legacy Safe accounts — still supports auto-redeem, never a reason to hide entries. */
    depositAddress: string;
    /** True only when all 3 on-chain operator approvals are on. Absent = old backend or chain read failed; hide all auto-redeem UI. */
    auto_redeem_enabled?: boolean;
}

export type PolymarketAccount = Response<PolymarketAccountData>;

export type PolymarketUpgradeTaskResponse = Response<{
    is_approved: boolean;
    is_wrapped: boolean;
    is_upgraded: boolean;
    usdce_balance: number;
}>;

export type PolymarketUpgradeResponse = Response<{
    hash: string;
    status: string;
}>;

export enum ErrorCode {
    InvalidPolymarketAccount = 2600,
    PolymarketAccountNotFound = 2606,
}

export interface PolymarketProfilePnL {
    owner: Address;
    proxy_address: Address;
    pnl: number;
    rank: number;
    displayInfo: {
        ensHandle?: string;
        avatarUrl: string;
        fireflyName: string;
        fireflyUid: string;
        fireflyAvatarUrl: string;
    };
}

export type PolymarketProfilePnLResponse = Response<PolymarketProfilePnL>;

/** Polymarket profile (`/v1/polymarket/profile/info`) — only the identity fields the wallet consumes. */
export interface PolymarketProfileData {
    wallet: Address;
    proxy: Address;
    /** Polymarket pseudonym. */
    platform_name: string;
    /** Polymarket avatar URL. */
    platform_avatar: string;
}

export type PolymarketProfileResponse = Response<PolymarketProfileData>;

export type PolymarketWithdrawResponse = Response<{
    hash: Hex | '';
    status: 'success' | 'failed';
    is_deposit_address: boolean;
    error_message: string;
}>;

export type PreviewPolymarketWithdrawResponse = Response<{
    amount: number;
    amount_usd: number;
    fee: number;
}>;

export interface WithdrawSupportedToken {
    chain_id: number;
    chain_name: string;
    chain_type?: string;
    token_address: string;
    token_symbol: string;
    token_name: string;
    min_checkout_usd: number;
    token_icon: string;
    token_decimals: number;
}

/** One asset of the v2 withdraw whitelist, in the backend's display order, with its per-chain tokens. */
export interface WithdrawSupportedTokenGroup {
    group_key?: string;
    token_symbol?: string;
    token_name: string;
    token_icon: string;
    is_multi_chain?: boolean;
    sort_priority?: number;
    networks: Array<Omit<WithdrawSupportedToken, 'token_name'>>;
}

export type WithdrawSupportedTokensResponse = Response<WithdrawSupportedTokenGroup[]>;

export interface DepositSupportedToken {
    token_address: string | null;
    chain_id: string | null;
    chain_name: string | null;
    token_decimals: string | null;
    token_symbol: string | null;
    token_name: string | null;
    token_icon: string | null;
    min_deposit_usd: number | null;
    min_checkout_usd: number | null;
}

export type DepositSupportedTokensResponse = Response<DepositSupportedToken[]>;

/** Per-chain deposit asset (from `deposit/supported_tokens/all`). */
export interface DepositAllSupportedTokenItem {
    token_symbol: string;
    token_name?: string;
    token_icon?: string;
    token_decimals?: number;
    token_address: string;
}

/** Deposit supported assets grouped by chain (from `deposit/supported_tokens/all`). */
export interface DepositAllSupportedTokensChain {
    chain_id: number;
    chain_name?: string;
    /** Deposit address family. `tron` uses the Tron relay; `evm`/`svm` use bridge addresses. */
    chain_type: 'evm' | 'svm' | 'tron';
    min_checkout_usd: number;
    tokens: DepositAllSupportedTokenItem[];
}

export type DepositAllSupportedTokensResponse = Response<DepositAllSupportedTokensChain[]>;

/** Bridge deposit addresses (from `deposit/address`). */
export interface PolymarketDepositAddresses {
    wallet_address?: string;
    tron: string | null;
    evm?: string | null;
    svm?: string | null;
    btc?: string | null;
}

export type PolymarketDepositAddressesResponse = Response<PolymarketDepositAddresses>;

/**
 * Per-transaction deposit status. The bridge emits these in UPPERCASE
 * (`DEPOSIT_DETECTED | PROCESSING | ORIGIN_TX_CONFIRMED | SUBMITTED | COMPLETED | FAILED`);
 * `useTronDepositStatusPolling` normalizes them to this lowercase union at the
 * feature boundary so the rest of the app can compare against stable values.
 */
export type TronDepositTransactionStatus =
    | 'deposit_detected'
    | 'processing'
    | 'origin_tx_confirmed'
    | 'submitted'
    | 'completed'
    | 'failed';

export interface TronDepositTransaction {
    from_chain_id: string | null;
    from_token_address: string | null;
    from_amount_base_unit: string | null;
    to_chain_id: string | null;
    to_token_address: string | null;
    status: TronDepositTransactionStatus;
    tx_hash: string | null;
    created_time_ms: number | null;
}

export interface TronDepositStatus {
    address: string | null;
    status: string | null;
    transactions: TronDepositTransaction[];
}

export type DepositStatusResponse = Response<TronDepositStatus>;

export interface CreatePolymarketOrderResult {
    orderId: string;
    takingAmount: string;
    makingAmount: string;
    transactionsHashes?: string[];
    status: string;
}

export interface CreatePolymarketLimitOrderBody {
    tokenId: string;
    price: number;
    side: 'BUY' | 'SELL';
    amount: number;
    /** Limit order lifetime; the backend defaults to GTC when omitted. */
    orderType?: 'GTC' | 'DAY_ET';
    /** Unix seconds expiration (sent for DAY_ET so display == actual order). */
    expiration?: number;
}

export interface CreatePolymarketMarketOrderBody {
    tokenId: string;
    side: 'BUY' | 'SELL';
    amount: number;
}

export type CreatePolymarketLimitOrderResponse = Response<CreatePolymarketOrderResult>;
export type CreatePolymarketMarketOrderResponse = Response<CreatePolymarketOrderResult>;

export type GetPolymarketToWinAmountResponse = Response<{
    win_amount: number;
    avg_price: number;
}>;

export type CancelPolymarketOrderResponse = Response<{}>;

export interface PolymarketClaimResult {
    status: string;
    hash: Hex | '';
    error_message?: string;
}

/** Share balance in 6-decimal base units at the outcome index; JSON numbers, not strings. */
type PolymarketClaimAmount = [number, number];

export interface PolymarketClaimV2Item {
    condition_id: string;
    /** Required for protocol v2 positions, which redeem through the Router. */
    token_id?: string;
    negative_risk: boolean;
    amount?: PolymarketClaimAmount;
}

export interface PolymarketBatchClaimV2Body {
    items: PolymarketClaimV2Item[];
    original_message: string;
    signature_message: string;
}

export type PolymarketClaimV2Response = Response<PolymarketClaimResult>;

export type PolymarketAutoRedeemAction = 'enable' | 'disable';

/** Challenge from `POST /polymarket/v2/polymarket/auto-redeem/challenge`; `message` must be signed verbatim. */
export type PolymarketAutoRedeemChallengeResponse = Response<{ message: string; expires_at: number }>;

/** Body of `POST /polymarket/v2/polymarket/auto-redeem/{enable,disable}`; `original_message` is the challenge message. */
export interface PolymarketAutoRedeemBody {
    original_message: string;
    signature_message: string;
}

export type PolymarketAutoRedeemResponse = Response<PolymarketClaimResult>;

export interface PolymarketPosition {
    is_closed: boolean;
    negRisk: boolean;
    isClaimable: boolean;
    isWin: boolean;
    /** true while the settlement (Won/Lost + PnL) is not yet computed. */
    isConfirming?: boolean;
    event_slugs: string[];
    cur_price: number;
    title: string;
    image: string;
    offset: number;
    closed_time: number;
    conditionId: string;
    vote_status: string;
    resolvedResult: string;
    umaResolutionStatus: 'resolved' | 'proposed' | 'disputed';
    umaResolutionStatuses: Array<'resolved' | 'proposed' | 'disputed'>;
    wallet: string;
    tokenId: string;
    Id: string;
    shares: number;
    total_buy: number;
    avg_price: number;
    current_value?: number;
    notfill_pnl: number;
    fill_pnl: number;
    pnl: number;
    pnl_rate: number;
    marketSlug: string;
    endDate?: string;
    endTime?: string;
}

export interface PolymarketPositionV2 {
    proxyWallet?: string;
    asset?: string;
    conditionId?: string;
    size?: number;
    avgPrice?: number;
    initialValue?: number;
    currentValue?: number;
    cashPnl?: number;
    percentPnl?: number;
    totalBought?: number;
    /** null while the settlement (deal price → realized PnL) is not yet computed by data-api. */
    realizedPnl?: number | null;
    percentRealizedPnl?: number;
    /** null until resolution; a resolved market snaps it to exactly 0 or 1. */
    curPrice?: number | null;
    redeemable?: boolean;
    mergeable?: boolean;
    title?: string;
    slug?: string;
    icon?: string;
    eventId?: string;
    eventSlug?: string;
    outcome?: string;
    outcomeIndex?: number;
    oppositeOutcome?: string;
    oppositeAsset?: string;
    endDate?: string;
    endTime?: string;
    negativeRisk?: boolean;
    timestamp?: number;
    resolvedResult?: string;
    umaResolutionStatus?: string;
    umaResolutionStatuses?: string[];
    topicId?: string;
    isMutil?: number;
}

/** Map v2 position to legacy PolymarketPosition for UI compatibility */
export function mapPolymarketV2ToLegacy(pos: PolymarketPositionV2, isClosed: boolean): PolymarketPosition {
    // Keyed on the caller's endpoint, not on field presence: the closed endpoint also returns
    // `redeemable: false` and `cashPnl: 0`, and the realized PnL lives in `realizedPnl`.
    const isCurrent = !isClosed;
    const curPrice = pos.curPrice ?? 0;
    const size = (isClosed ? pos.totalBought : pos.size) ?? 0;
    const avgPrice = pos.avgPrice ?? 0;
    const totalBought = pos.totalBought ?? 0;
    const pnl = (isCurrent ? pos.cashPnl : pos.realizedPnl) || 0;
    const totalTrade = totalBought * avgPrice;
    const pnlRate =
        isCurrent && pos.percentPnl ? pos.percentPnl / 100 : totalTrade > 0 ? Math.max(pnl / totalTrade, -1) : 0;
    // Settlement not yet computed by data-api: closed rows keep realizedPnl null until settled
    // (0 is a settled breakeven); redeemable rows keep curPrice a mid price until it snaps to
    // 0/1. Gated on `redeemable === true` — the key is present on every current-endpoint row,
    // so ordinary open positions would otherwise always match.
    const isConfirming = isClosed
        ? pos.realizedPnl === null || pos.realizedPnl === undefined
        : pos.redeemable === true &&
          (pos.curPrice === null || pos.curPrice === undefined || (pos.curPrice > 0 && pos.curPrice < 1));

    return {
        is_closed: isClosed,
        negRisk: pos.negativeRisk ?? false,
        isClaimable: pos.redeemable ?? false,
        isWin: pnl > 0,
        isConfirming,
        event_slugs: pos.eventSlug ? [pos.eventSlug] : [],
        cur_price: curPrice,
        current_value: isClosed ? totalTrade + pnl : (pos.currentValue ?? curPrice * size),
        title: pos.title ?? '',
        image: pos.icon ?? '',
        offset: pos.outcomeIndex ?? 0,
        closed_time: pos.timestamp ?? 0,
        conditionId: pos.conditionId ?? '',
        vote_status: pos.outcome ?? '',
        resolvedResult: pos.resolvedResult ?? '',
        umaResolutionStatus: (pos.umaResolutionStatus as PolymarketPosition['umaResolutionStatus']) ?? 'resolved',
        umaResolutionStatuses: [],
        wallet: pos.proxyWallet ?? '',
        tokenId: pos.asset ?? '',
        Id: pos.asset ?? pos.conditionId ?? '',
        shares: size,
        total_buy: pos.totalBought ?? 0,
        avg_price: pos.avgPrice ?? 0,
        notfill_pnl: pos.realizedPnl ?? 0,
        fill_pnl: 0,
        pnl,
        pnl_rate: pnlRate,
        marketSlug: pos.slug ?? '',
        endDate: pos.endDate,
        endTime: pos.endTime,
    };
}

enum PolymarketOrderSide {
    BUY = 'BUY',
    SELL = 'SELL',
}

enum PolymarketOpenOrderStatus {
    LIVE = 'LIVE',
    MATCHED = 'MATCHED',
    DELAYED = 'DELAYED',
    UNMATCHED = 'UNMATCHED',
    CANCELED = 'CANCELED',
}

enum PolymarketOrderType {
    GTC = 'GTC',
    FOK = 'FOK',
}

export interface PolymarketOpenOrderDetail {
    id: string;
    status: PolymarketOpenOrderStatus | string;
    owner: string;
    maker_address: string;
    market: string;
    asset_id: string;
    side: PolymarketOrderSide | string;
    title: string;
    icon: string;
    outcome_index: number;
    original_size: string;
    size_matched: string;
    price: string;
    outcome: string;
    expiration: string;
    order_type: PolymarketOrderType | string;
    associate_trades: string[];
    created_at: number;
    /** Unix seconds expiration, enriched by the backend for DAY_ET orders. */
    expires_at?: number;
    expires_at_et?: string;
    /** DAY_ET timezone, e.g. "America/New_York". */
    timezone?: string;
}

export type GetPolymarketAccountOpenOrdersResponse = Response<{
    list: PolymarketOpenOrderDetail[];
    cursor: string | null;
}>;

export type GetPolymarketHistoryResponse = Response<{
    result: PolymarketTransaction[];
    cursor: string;
}>;

export type PolymarketActivityResponse = Response<{
    result: PolymarketActivityItem[];
    cursor: string | null;
}>;

/**
 * Reward record types returned by the backend for prediction campaigns
 * (FIFA `fifa_*`, CS2 / shared Polymarket `polymarket_activity_*`).
 * `amount` is a USDC integer string with 6 decimals (1e6), same as deposit/withdraw.
 */
export type PolymarketRewardType =
    | 'fifa_camp_reward'
    | 'fifa_daily_reward'
    | 'fifa_rank_reward'
    | 'fifa_position_gift_reward'
    | 'fifa_volume_reward'
    | 'polymarket_activity_daily_reward'
    | 'polymarket_activity_rank_reward';

export type PolymarketActivityItem =
    | {
          type: 'trade';
          proxyWallet: string;
          timestamp: number; // seconds
          transactionHash: string;
          /**
           * Some backend rows may omit this field (still marked as `type: trade`).
           * UI should handle missing trade details gracefully.
           */
          trade?: PolymarketActivityMarketAction;
      }
    | {
          type: 'claim';
          proxyWallet: string;
          timestamp: number; // seconds
          transactionHash: string;
          /**
           * Some backend rows may omit this field.
           */
          claim?: PolymarketActivityMarketAction;
          /**
           * V2 API returns trade field for claim records.
           */
          trade?: PolymarketActivityMarketAction;
      }
    | {
          type: 'lost';
          proxyWallet: string;
          timestamp: number; // seconds
          transactionHash: string;
          trade?: PolymarketActivityMarketAction;
      }
    | {
          type: 'deposit';
          proxyWallet: string;
          timestamp: number; // seconds
          transactionHash: string;
          /**
           * Deposit metadata.
           *
           * `amount` is typically a USDC integer string with 6 decimals (1e6).
           */
          depositWithdraw?: {
              tx_type: 'deposit' | string;
              target_address?: string;
              amount?: string;
          };
      }
    | {
          type: 'withdraw';
          proxyWallet: string;
          timestamp: number; // seconds
          transactionHash: string;
          /**
           * Withdraw metadata.
           *
           * `amount` is typically a USDC integer string with 6 decimals (1e6).
           */
          depositWithdraw?: {
              tx_type: 'withdraw' | string;
              target_address?: string;
              amount?: string;
          };
      }
    | {
          type: PolymarketRewardType;
          proxyWallet: string;
          timestamp: number; // seconds (= tx-hash time, from backend event_time)
          transactionHash: string;
          /**
           * Reward metadata. Same shape as deposit/withdraw.
           *
           * `amount` is typically a USDC integer string with 6 decimals (1e6).
           */
          depositWithdraw?: {
              tx_type: string;
              target_address?: string;
              amount?: string;
          };
      };

export interface PolymarketActivityMarketAction {
    side: 'buy' | 'sell' | '';
    size: string;
    usdcSize: string;
    price: string;
    asset: string;
    outcome?: string;
    outcomeIndex: number;
    title: string;
    slug: string;
    icon: string;
    eventSlug: string;
    eventId: number;
}

export interface PolymarketTransaction {
    owner: string;
    wallet: string;
    platform: 'polymarket';
    proxyWallet: string;
    timestamp: number;
    blockNumber: number;
    blockNumberSort: number;
    chain_id: number;
    size: string; // string number
    usdcSize: string; // string usdc amount
    transactionHash: string;
    price: string;
    asset: string;
    side: 'buy' | 'sell';
    outcome: 'Yes' | 'No' | string;
    outcomeIndex: number;
    conditionId: string;
    conditionOutcomes: string[];
    conditionOutcomePrices: string[];
    parent_title: string;
    title: string;
    url: string;
    topicId: string;
    isMutil: number;
    image: string;
    volume: string;
    umaResolutionStatus: string;
    resolvedResult: number;
    endDate: string; // ISO Date String
    rawData: MarketRawData;
    displayInfo: UserDisplayInfo;
    followingSources: any[];
    has_bookmarked: boolean;
    like_count: number;
    is_like: boolean;
}

interface MarketRawData {
    acceptingOrders: boolean;
    acceptingOrdersTimestamp: string;
    active: boolean;
    approved: boolean;
    archived: boolean;
    automaticallyActive: boolean;
    automaticallyResolved?: boolean;
    bestAsk?: number;
    bestBid?: number;
    clearBookOnStart: boolean;
    clobTokenIds: string; // JSON string
    /** Protocol v2 position ids; read outcome ids through `getPolymarketOutcomeIds`. */
    positionIds?: string[];
    version?: string;
    closed: boolean;
    closedTime?: string;
    conditionId: string;
    createdAt: string;
    customLiveness: number;
    cyom: boolean;
    deploying: boolean;
    deployingTimestamp: string;
    description: string;
    enableOrderBook: boolean;
    endDate: string;
    endDateIso: string;
    events: MarketEvent[];
    featured: boolean;
    feesEnabled: boolean;
    funded: boolean;
    groupItemThreshold: string;
    groupItemTitle: string;
    hasReviewedDates: boolean;
    holdingRewardsEnabled: boolean;
    icon: string;
    id: string;
    image: string;
    lastTradePrice: number;
    manualActivation: boolean;
    marketMakerAddress: string;
    negRisk: boolean;
    new: boolean;
    oneDayPriceChange: number;
    oneHourPriceChange?: number;
    oneMonthPriceChange: number;
    oneWeekPriceChange: number;
    orderMinSize: number;
    orderPriceMinTickSize: number;
    outcomePrices: string; // JSON string
    outcomes: string; // JSON string
    pagerDutyNotificationEnabled: boolean;
    pendingDeployment: boolean;
    question: string;
    questionID: string;
    ready: boolean;
    requiresTranslation: boolean;
    resolutionSource: string;
    resolvedBy?: string;
    restricted: boolean;
    rewardsMaxSpread: number;
    rewardsMinSize: number;
    rfqEnabled: boolean;
    slug: string;
    startDate: string;
    startDateIso: string;
    submitted_by: string;
    tags: MarketTag[];
    umaBond: string;
    umaEndDate?: string;
    umaResolutionStatus: string;
    umaResolutionStatuses?: string;
    umaReward: string;
    updatedAt: string;
    volume: string;
    volumeNum: number;

    volume1mo: number;
    volume1wk: number;
    volume1yr: number;
    volume24hr?: number;
}

interface MarketEvent {
    id: string;
    title: string;
    ticker: string;
    slug: string;
    description: string;
    active: boolean;
    closed: boolean;
    volume: number;
    createdAt: string;
    endDate: string;
    image: string;
    icon: string;
    restricted: boolean;
}

interface MarketTag {
    id: string;
    label: string;
    slug: string;
    createdAt?: string;
    forceShow?: boolean;
    updatedAt?: string;
}

interface UserDisplayInfo {
    ensHandle: string | null;
    avatarUrl: string;
    fireflyName: string;
    fireflyUid: string;
    fireflyAvatarUrl: string;
}
// #region Perps withdraw (Relay) — FW-8185

/**
 * Where a perps withdraw lands besides the user's embedded wallet: `polymarket` is their own
 * Predictions wallet, which the backend looks up; it takes Polygon pUSD only.
 */
export type PerpsWithdrawDestination = 'polymarket';

/** Body of `POST /v1/perps/withdraw/quote` and `/submit`. */
export interface PerpsWithdrawRequest {
    /** Relay destination chain id (the EVM chain id, or 101 for Solana). */
    destinationChainId: string;
    /** Destination token address; the zero address means the native asset. */
    destinationCurrency: string;
    /** Perps USDC amount in raw units with Hyperliquid's 8 decimals ("1000000000" = 10 USDC). */
    amount: string;
    /** Left out, the withdraw lands in the embedded wallet (the Solana one for chain 101). */
    destination?: PerpsWithdrawDestination;
    slippage?: string;
    originChainId?: string;
    originCurrency?: string;
    signatureChainId?: number;
    privy_code_hash?: string;
    privy_code_id?: string;
}

/**
 * Relay `/quote/v2` passthrough. Only the fields the wallet reads are typed;
 * everything else (currencies, amounts, per-step items) stays opaque.
 */
/** One leg of Relay's top-level fee breakdown; `amountUsd` is what it costs in USD. */
export interface PerpsWithdrawQuoteFee {
    amountUsd?: number | string;
}

export interface PerpsWithdrawQuote {
    /** Relay's fee breakdown: the user pays gas + relayer + app, minus any subsidized part. */
    fees?: {
        gas?: PerpsWithdrawQuoteFee;
        relayer?: PerpsWithdrawQuoteFee;
        app?: PerpsWithdrawQuoteFee;
        subsidized?: PerpsWithdrawQuoteFee;
    };
    /**
     * What the destination receives: `amount` (estimate) and `minimumAmount` (after slippage) in
     * base units, or `amountFormatted` in decimal units.
     */
    details?: {
        currencyOut?: {
            currency?: { symbol?: string; decimals?: number };
            amount?: string;
            amountFormatted?: string;
            minimumAmount?: string;
        };
    };
    steps?: Array<{
        id?: string;
        requestId?: string;
        // Null on Hyperliquid-origin quotes; the amounts live in the top-level `fees`.
        fees?: Array<{ amountInUsd?: number | string }> | null;
    }>;
    [key: string]: unknown;
}

export interface PerpsWithdrawExecuteResult {
    /** Poll `GET /v1/perps/withdraw/status` with this id. */
    requestId: string;
    /** Privy wallet that initiated the withdrawal. */
    address: string;
}

/**
 * `pending`, `success` and `fail` are what the backend returns now: it waits for the destination
 * transaction before `success`, reports Relay's `delayed` as `pending` and `refund`/`failure` as
 * `fail`. The other values are Relay's own, which older backends passed through.
 */
export type PerpsWithdrawStatusValue =
    | 'waiting'
    | 'depositing'
    | 'pending'
    | 'submitted'
    | 'success'
    | 'delayed'
    | 'refund'
    | 'failure'
    | 'fail';

export interface PerpsWithdrawStatus {
    status: PerpsWithdrawStatusValue;
    /** Relay's own status, untouched: `delayed` while `status` says `pending` means the funds arrive late. */
    relayStatus?: string;
    details?: string;
    inTxHashes?: string[];
    txHashes?: string[];
    updatedAt?: number;
    originChainId?: number;
    destinationChainId?: number;
    failReason?: string | null;
    refundFailReason?: string | null;
}

export type PerpsWithdrawQuoteResponse = Response<PerpsWithdrawQuote>;

/** `GET /v1/perps/config` (MX-19209). Empty strings and `0` mean the backend has no value configured. */
export interface PerpsConfig {
    /** Hyperliquid builder address. */
    builderCode: string;
    /** Builder fee in Hyperliquid `f` units, tenths of a basis point (`50` = 0.05%), clamped to 0..100. */
    rate: number;
    referralCode: string;
}

export type PerpsConfigResponse = Response<PerpsConfig>;
export type PerpsWithdrawExecuteResponse = Response<PerpsWithdrawExecuteResult>;
export type PerpsWithdrawStatusResponse = Response<PerpsWithdrawStatus>;

// #endregion
