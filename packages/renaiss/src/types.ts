/**
 * Renaiss (Firefly Cards) types for the `/v1/renaiss/*` BFF.
 *
 * Most payloads are Renaiss JSON passed through without a backend schema, so every field the
 * samples showed as nullable stays nullable here. Unit conventions:
 * - `*InUsdt` / `*InUSDT` / `safeUsdt`: USDT base units, 18 decimals, as a decimal integer string
 *   (`"28000000000000000000"` = $28). Format with `formatUsdtBaseUnits`.
 * - `*InUsd` / `*InUSD`: US cents as a decimal integer string (`"3100"` = $31). Format with
 *   `formatUsdCents`.
 * Never convert either to a JS number for arithmetic; use `bignumber.js`.
 */

export type RenaissNetwork = 'mainnet' | 'testnet';

/** A decimal integer string in USDT base units (18 decimals). */
export type UsdtBaseUnits = string;
/** A decimal integer string in US cents. */
export type UsdCents = string;

export const CardPackStage = {
    Countdown: 'countdown',
    Active: 'active',
    SoldOutOrRestocking: 'soldout-or-restocking',
    Archived: 'archived',
} as const;
export type CardPackStage = (typeof CardPackStage)[keyof typeof CardPackStage];

export const CardPackType = {
    V3: 'v3',
    V3Limited: 'v3-limited',
} as const;
export type CardPackType = (typeof CardPackType)[keyof typeof CardPackType];

export interface RenaissPagination {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
}

/** Offset pagination without a total (pull history, buyback offers). */
export interface RenaissOffsetPagination {
    limit: number;
    offset: number;
    hasMore: boolean;
    total?: number;
}

export interface RenaissCursorPagination {
    nextCursor: string | null;
}

export interface CardPack {
    id: string;
    slug: string;
    name: string;
    /** `v3-limited` renders as "Limited", anything else as "Infinite". */
    packType: CardPackType | (string & {});
    stage: CardPackStage | (string & {});
    description: string;
    author: string;
    /** Price per pull, 18-decimal USDT base units. */
    priceInUsdt: UsdtBaseUnits;
    /** Expected value per pull, cents. */
    expectedValueInUsd: UsdCents;
    /** FMV of the featured (top prize) card, cents. */
    featuredCardFmvInUsd: UsdCents | null;
    /** Banner media (`.mp4`, sometimes `.webp`); there is no static cover image. */
    packBannerVideoUrl: string | null;
    gachaMachineVideoUrl: string | null;
    gachaRippingPackAnimationVideoUrl: string | null;
    /** `0x` + 64 hex; the Renaiss Fair `machine` parameter. */
    onChainPackId: string;
    vendingMachineAddress: string;
}

export interface CardPackTier {
    /** Higher is rarer. */
    tier: number;
    /** `S` | `A` | `B` | `C` | `D` | `TOP` | `legendary` | `epic` | `rare` | `uncommon` | `common` … */
    name: string;
    /** Percentage (e.g. `13`) or `'UNDER-1-PERCENT'`. */
    chance: number | 'UNDER-1-PERCENT';
    /** Cents; present only when the backend card cache is filled. */
    minBuybackBaseValueInUsd?: UsdCents | null;
    /** Cents; present only when the backend card cache is filled. */
    maxBuybackBaseValueInUsd?: UsdCents | null;
    cardCount?: number;
}

/** One step of a pack's buyback: the rate on offer until that many seconds after the pull. */
export interface CardPackBuybackTier {
    /** Whole percent of the BBBV, e.g. `90`. */
    buybackPercentage: number;
    buybackExpiredInSeconds: number;
}

export interface CardPackWithTiers extends CardPack {
    tiers: CardPackTier[];
    buybackConfig?: CardPackBuybackTier[] | null;
    /** The live samples nest the buyback window inside `cardPack`. */
    buybackWindowSeconds?: number;
}

export interface CardPackDetail {
    cardPack: CardPackWithTiers;
    /** Documented at the top level; the samples carry it on `cardPack` instead. Read both. */
    buybackWindowSeconds?: number;
}

export interface CardPacksResponse {
    cardPacks: CardPack[];
    pagination: RenaissPagination;
}

export interface GachaCard {
    tokenId: string | null;
    name: string | null;
    tier: string | null;
    /** Cents. */
    buybackBaseValueInUsd: UsdCents | null;
    frontImageUrl: string | null;
    psaCert: string | null;
    packId: string | null;
    packSlug: string | null;
    packName: string | null;
    onChainPackId: string | null;
    /** The card's set (series), when the backend sends it; the hover tooltip shows it above the name. */
    setName?: string | null;
}

export interface PackContentsResponse {
    /** `cards` and `items` carry the same list. */
    cards: GachaCard[];
    items: GachaCard[];
    pagination: RenaissPagination;
}

export interface PullHistoryItem {
    tokenId: string;
    name: string;
    tier: string;
    /** Cents. */
    buybackBaseValueInUsd: UsdCents | null;
    frontImageUrl: string | null;
    /** The card's set (series), when the backend sends it; the hover tooltip shows it above the name. */
    setName?: string | null;
}

export interface PullHistoryResponse {
    cardPack: CardPack;
    buybackWindowSeconds: number;
    pulls: PullHistoryItem[];
    pagination: RenaissOffsetPagination;
}

/**
 * One card of a `RenaissUserPull`. Renaiss itself sends only the ids and tx hashes; the backend adds
 * `name`, `tier`, `frontImageUrl` and `packSlug` when it could enrich them (`GET cards/:tokenId` is
 * the fallback). Every field is optional: the BFF passes it through without a schema.
 */
export interface RenaissUserPullDraw {
    settlementId?: string | null;
    tokenId?: string | null;
    releaseTxHash?: string | null;
    buybackTxHash?: string | null;
    name?: string | null;
    tier?: string | null;
    frontImageUrl?: string | null;
    packSlug?: string | null;
}

/**
 * One multi-pull of `GET users/:walletAddress/pull-history` (the hosted EOA, Privy or owner address all
 * resolve to the custodial owner), the Renaiss v2 group shape since 2026-10-13. Listed as soon as
 * the pull resolves, before Renaiss releases the tokens.
 */
export interface RenaissUserPull {
    permitFundTxHash?: string | null;
    packId?: string | null;
    packName?: string | null;
    /** ISO 8601. */
    pulledAt?: string | null;
    numOfTokens?: number | null;
    buyerWalletAddress?: string | null;
    /** `RESOLVED` once the draws are known. */
    status?: string | null;
    draws?: RenaissUserPullDraw[] | null;
}

/** Newest first; `limit` is at most 100. */
export interface RenaissUserPullHistoryResponse {
    pulls?: RenaissUserPull[] | null;
    limit?: number | null;
    offset?: number | null;
    hasMore?: boolean | null;
}

export interface RenaissUserRef {
    id: string | null;
    username: string | null;
    avatarUrl: string | null;
}

/**
 * One card trait. The v1 collectible named it `trait`; the v2 reads the BFF serves since
 * 2026-10-21 may name it `trait_type` (OpenSea style) or leave it out, so every field is optional.
 */
export interface RenaissCollectibleAttribute {
    trait?: string | null;
    trait_type?: string | null;
    /** The card read (`cards/:tokenId`) names the trait here. */
    key?: string | null;
    value?: string | number | null;
}

export interface RenaissVaultProviderInfo {
    id: string;
    businessName: string;
    countryCode: string;
    venue: string;
}

export interface RenaissCollectible {
    tokenId: string;
    /** `POKEMON` | `ONE_PIECE` | … */
    type: string;
    name: string;
    setName: string | null;
    cardNumber: string | null;
    pokemonName: string | null;
    ownerAddress: string;
    /** `'NO-ASK-PRICE'` or 18-decimal USDT base units. */
    askPriceInUSDT: UsdtBaseUnits | 'NO-ASK-PRICE';
    askExpiresAt: string | null;
    /** Cents. */
    fmvPriceInUSD: UsdCents | null;
    /** Cents; the card read (`cards/:tokenId`) spells the FMV like this instead of `fmvPriceInUSD`. */
    fmvPriceInUsd?: UsdCents | null;
    fmvUpdatedAt: string | null;
    frontImageUrl: string | null;
    backImageUrl: string | null;
    frontWithoutStandImageUrl: string | null;
    /** e.g. Serial, Language. */
    attributes: RenaissCollectibleAttribute[];
    reservation: unknown;
    vaultLocation: string | null;
    vaultProviderInfo: RenaissVaultProviderInfo | null;
    vaultRegionCountryCode: string | null;
    gradingCompany: string | null;
    grade: string | null;
    year: number | null;
    owner: RenaissUserRef | null;
    ownerBy: (RenaissUserRef & { address: string }) | null;
    /** Cents; not in the samples yet, rendered only when present. */
    buybackBaseValueInUsd?: UsdCents | null;
}

export interface RenaissCardPricing {
    price: unknown;
    top_offer: unknown;
    last_sale: unknown;
    price_history: unknown[];
    offers: unknown[];
    /** Cents; not in the samples yet, rendered only when present. */
    buybackBaseValueInUsd?: UsdCents | null;
}

export const RenaissActivityType = {
    GachaV3Pull: 'gacha-v3-pull',
    GachaV3Buyback: 'gacha-v3-buyback',
    /** The settlement (release to the owner) of a pulled card once its buyback window has passed. */
    GachaV3ReleaseToken: 'gacha-v3-release-token',
    Pull: 'pull',
    Buyback: 'buyback',
    PerpPull: 'perp-pull',
    PerpBuyback: 'perp-buyback',
    Mint: 'mint',
    Buy: 'buy',
    Sell: 'sell',
    /** USDT into the hosted EOA; only with `includeFunding=true` (Firefly's own record). */
    Deposit: 'deposit',
    /** USDT out of the hosted EOA; only with `includeFunding=true` (Firefly's own record). */
    Withdraw: 'withdraw',
} as const;
export type RenaissActivityType = (typeof RenaissActivityType)[keyof typeof RenaissActivityType];

export interface RenaissActivityItem {
    tokenId: string | null;
    title?: string | null;
    name?: string | null;
    imageUrl?: string | null;
    frontImageUrl?: string | null;
    tier?: string | null;
}

/**
 * A card listed on a v2 feed row (`collectibles`): the gacha pull and buyback rows name the card
 * only here, with `item` and `card` left empty.
 */
export interface RenaissActivityCollectible {
    tokenId?: string | null;
    name?: string | null;
    subtitle?: string | null;
    frontImageUrl?: string | null;
    tier?: string | null;
    /** 18-decimal USDT base units, on a buyback row. */
    buybackPaidInUsdt?: UsdtBaseUnits | null;
}

/** The `depositWithdraw` detail of a `deposit` / `withdraw` row. */
export interface RenaissActivityFunding {
    tx_type: 'deposit' | 'withdraw' | (string & {});
    /** The sender of a deposit, the recipient of a withdrawal. */
    target_address: string;
    /** 18-decimal USDT base units. */
    amount: UsdtBaseUnits;
    chain_id: number;
    log_index: number;
    /** A withdrawal bridged elsewhere: the destination chain, token and amount (in its own units). */
    target_chain_id?: number | null;
    target_token?: string | null;
    target_token_amount?: string | null;
}

export interface RenaissActivity {
    type: RenaissActivityType | (string & {});
    user: string;
    /** Unix seconds as a string. */
    timestamp: string;
    blockNumber?: string;
    txHash: string;
    /** The row's position in its transaction; the v2 feed sends `null`. */
    ordinal?: string | null;
    tokenId?: string | null;
    tokenAmount?: string | null;
    /** 18-decimal USDT base units. */
    priceInUsdt?: UsdtBaseUnits | null;
    /** 18-decimal USDT base units. */
    totalAmount?: UsdtBaseUnits | null;
    nftTokenId?: string | null;
    /** On-chain pack id (`0x` + 64 hex) of a gacha pull row. */
    packId?: string | null;
    /** The release id of a `gacha-v3-release-token` row. */
    releaseTokenId?: string | null;
    /** The buyback ids settled by a `gacha-v3-buyback` row. */
    buybackIds?: string[] | null;
    /** Pull rows carry the pack here (`item.tokenId === '0'`). */
    item?: RenaissActivityItem | null;
    card?: GachaCard | null;
    collectibles?: RenaissActivityCollectible[] | null;
    /** A `deposit` / `withdraw` row: 18-decimal USDT base units. */
    amount?: UsdtBaseUnits | null;
    depositWithdraw?: RenaissActivityFunding | null;
}

export interface RenaissActivitiesResponse {
    activities: RenaissActivity[];
    nextCursor: string | null;
}

export interface RenaissCardDetail {
    collectible: RenaissCollectible;
    pricing: RenaissCardPricing | null;
    activities: RenaissActivitiesResponse | null;
}

/**
 * Setup state of `GET account` / `POST createAccount`: `none` = never created, `pending` = the
 * backend is still signing in the hosted EOA and approving Permit2 / the NFT contracts, `ready` =
 * usable. `onboarded` alone (the SIWE step) is not enough to pull.
 */
export type RenaissAccountStatus = 'ready' | 'pending' | 'none';

/**
 * `GET account` / `POST createAccount` (2026-10-21 model: one hosted EOA per Firefly account, no
 * hosted EOA). Only `ready === true` or `status === 'ready'` is usable (see `isRenaissAccountReady`);
 * `depositAddress` is the hosted EOA and the address every other Renaiss query is keyed by.
 */
export interface RenaissAccount {
    network: RenaissNetwork;
    chainId: number;
    ready: boolean;
    status?: RenaissAccountStatus | null;
    /** SIWE done; the contract approvals may still be pending. */
    onboarded: boolean;
    /** The hosted EOA that holds the cash and the cards; `null` until createAccount created it. */
    ownerWalletAddress: string | null;
    /** Where USDT is sent to fund the account: the hosted EOA again; `null` until it exists. */
    depositAddress: string | null;
    /** The Privy wallet the account was opened from. */
    fireflyWalletAddress: string | null;
    permit2Approved: boolean;
}

/**
 * `GET users/:walletAddress` (a Privy or a hosted EOA address); `address` echoes the queried address.
 * For an address Firefly did not open, `ownerWalletAddress` echoes it and the rest is empty.
 */
export interface RenaissUserAccount extends RenaissAccount {
    address: string;
}

export interface RenaissFundingToken {
    symbol: string;
    address: string;
    decimals: number;
}

/** The `deposit` block of `GET wallet/funding`. */
export interface RenaissFundingDepositInfo {
    /** `'erc20_or_relay'` */
    method: string;
    /** `'erc20_transfer'` */
    usdtMethod: string;
    /** `'relay'` */
    otherTokenMethod: string;
    solanaChainId?: number;
    signer: 'client' | (string & {});
    clientSubmit: boolean;
    sponsored: boolean;
    /** `true`: the sender pays source-chain gas (BNB on BSC). */
    requiresNativeGas: boolean;
    chainId: number;
    /** USDT contract on the account's chain. */
    token: string;
    /** The hosted EOA. */
    to: string;
}

/** The `withdraw` block of `GET wallet/funding`. */
export interface RenaissFundingWithdrawInfo {
    method: string;
    usdtMethod: string;
    otherTokenMethod: string;
    signer: 'custodied' | (string & {});
    gasPayer: 'firefly' | (string & {});
    sponsored: boolean;
    requiresNativeGas: boolean;
}

/** `GET wallet/funding`; public, by the Privy or the hosted EOA address (both resolve to the account). */
export interface RenaissWalletFunding {
    walletAddress: string;
    /** The hosted EOA; `null` before the account exists. */
    depositAddress: string | null;
    ownerSigner?: string;
    chainId: number;
    chainName: string;
    nativeCurrency?: string;
    explorerUrl: string;
    token: RenaissFundingToken;
    balances: {
        /** 18-decimal USDT base units. */
        safeUsdt: UsdtBaseUnits | null;
    };
    deposit: RenaissFundingDepositInfo;
    withdraw: RenaissFundingWithdrawInfo;
}

/** `POST wallet/deposit/prepare` body (JWT). Omit `tokenAddress`/`chainId` for USDT on the account's chain. */
export interface RenaissDepositPrepareRequest {
    /** Base units of the source token as a decimal string (18 for BSC USDT). */
    amount: string;
    /** Any EVM or Solana address; the Privy EVM wallet in the Firefly Wallet. */
    fromAddress: string;
    /** Source token; the network's USDT when left out. */
    tokenAddress?: string;
    /** Source chain; the network's chain when left out. */
    chainId?: number;
}

/** An unsigned EVM transaction to broadcast from `fromAddress`. Typed from the doc, not verified live. */
export interface RenaissUnsignedTransaction {
    to: string;
    data: string;
    /** Hex or decimal string. */
    value?: string;
    chainId?: number;
    from?: string;
    gas?: string;
}

/** A token side of a Relay quote. */
export interface RenaissRelayQuoteToken {
    tokenSymbol?: string;
    /** Decimals of the token; the backend sends a string. */
    decimal?: number | string;
    tokenUnitPrice?: string | number;
    [key: string]: unknown;
}

/** The Relay quote of a deposit or withdraw that swaps or bridges; `null` for a plain USDT transfer. */
export interface RenaissRelayQuote {
    /** Source token base units. */
    fromTokenAmount?: string;
    /** Estimated destination token base units (Relay `currencyOut.amount`). */
    toTokenAmount?: string;
    /** Guaranteed destination token base units after slippage (Relay `currencyOut.minimumAmount`). */
    minReceiveAmount?: string;
    fromToken?: RenaissRelayQuoteToken;
    toToken?: RenaissRelayQuoteToken;
}

/**
 * `POST wallet/deposit/prepare` response. Broadcast `approveTransaction` (when present) before `transaction`.
 * `erc20_transfer`: the Renaiss USDT on its chain, no quote; `relay`: any other EVM token, swapped or bridged
 * into the account's USDT inside `transaction`.
 */
export interface RenaissDepositPrepareResponse {
    transaction: RenaissUnsignedTransaction;
    approveTransaction?: RenaissUnsignedTransaction | null;
    method?: 'erc20_transfer' | 'relay' | 'relay_solana' | (string & {});
    quote?: RenaissRelayQuote | null;
    [key: string]: unknown;
}

/** `POST wallet/withdraw/prepare` body (JWT). `tokenAddress`/`chainId` are the target; omit them for USDT on the account's chain. */
export interface RenaissWithdrawRequest {
    /** 18-decimal USDT base units. */
    amount: string;
    /** Any recipient, never the hosted EOA itself. */
    toAddress: string;
    tokenAddress?: string;
    chainId?: number;
}

/**
 * `POST wallet/withdraw` body: the prepare body plus a UUID v4 the client generates and keeps for
 * every retry of the same withdrawal (the backend refuses a second withdrawal under a known key
 * with a different amount, token, chain or recipient, and never runs a key twice).
 */
export interface RenaissWithdrawSubmitRequest extends RenaissWithdrawRequest {
    idempotencyKey: string;
}

/**
 * Where a withdrawal session is: the backend funds the hosted EOA with gas, approves when needed,
 * then broadcasts the transfer or the Relay swap. `submitted` carries `hash`; `failed` is final;
 * `submission_unknown` means the broadcast answer was lost and the backend is reconciling.
 */
export type RenaissWithdrawSessionStatus =
    | 'pending'
    | 'processing'
    | 'funding_gas'
    | 'approval_pending'
    | 'submitting_approval'
    | 'submitting_withdraw'
    | 'submitted'
    | 'failed'
    | 'submission_unknown';

/** `POST wallet/withdraw` answers at once; poll `GET wallet/withdraw/sessions/:sessionId`. */
export interface RenaissWithdrawResponse {
    sessionId: string;
    status: RenaissWithdrawSessionStatus | (string & {});
}

/**
 * `GET wallet/withdraw/sessions/:sessionId` (the signed-in account's own sessions only). Once `hash`
 * is set, `wallet/withdraw/status` reports the chain / Relay outcome. No session reports the
 * delivered amount, so a prepare quote's `minReceiveAmount` is the only bound on it.
 */
export interface RenaissWithdrawSession {
    sessionId: string;
    status: RenaissWithdrawSessionStatus | (string & {});
    phase?: 'approval' | 'withdraw' | null;
    /** The withdraw transaction hash, once broadcast. */
    hash?: string | null;
    approvalHash?: string | null;
    method?: string | null;
    chainId?: number | null;
    destinationChainId?: number | null;
    from?: string | null;
    to?: string | null;
    /** 18-decimal USDT base units. */
    amount?: string | null;
    /** Set with `failed`. */
    errorType?: string | null;
}

/**
 * `POST wallet/withdraw/prepare` response: side-effect free (`clientSubmit: false`, the backend
 * broadcasts), so it serves as the fee and receive preview. `erc20_transfer`: USDT on the account's
 * chain, no quote; otherwise a Relay swap or bridge described by `quote`.
 */
/**
 * The daily allowance of server-paid withdrawals (per Firefly account, per UTC day). Once
 * `remaining` is 0, prepare and submit answer 2720 until `resetsAt`.
 */
export interface RenaissWithdrawGasSponsorship {
    remaining: number;
    limit: number;
    /** `YYYY-MM-DD`, UTC. */
    utcDay?: string;
    /** ISO time of the next UTC midnight. */
    resetsAt?: string;
}

export interface RenaissWithdrawPrepareResponse {
    method?: 'erc20_transfer' | 'relay' | 'relay_solana' | (string & {});
    clientSubmit?: boolean;
    quote?: RenaissRelayQuote | null;
    gasPayer?: 'server' | 'user';
    gasSponsorship?: RenaissWithdrawGasSponsorship | null;
    [key: string]: unknown;
}

export const RenaissTransferStatus = {
    Pending: 'pending',
    Success: 'success',
    Fail: 'fail',
} as const;
export type RenaissTransferStatus = (typeof RenaissTransferStatus)[keyof typeof RenaissTransferStatus];

/**
 * `GET wallet/deposit/status?hash&chainId` and `GET wallet/withdraw/status?hash&chainId`. An unknown
 * hash stays `pending` forever, so every poll needs a deadline.
 */
export interface RenaissTransferStatusResponse {
    hash: string;
    status: RenaissTransferStatus | (string & {});
    method: 'onchain' | 'relay' | (string & {});
    chainId: number;
    destinationChainId: number;
    /** Relay only: the hash on the destination chain (deposit: the transaction into the hosted EOA). */
    destinationHash: string | null;
    error: string | null;
}

/** A card the hosted EOA holds. The route is untyped upstream, so every field is optional. */
export interface RenaissOwnedCard {
    tokenId: string;
    name?: string | null;
    setName?: string | null;
    cardNumber?: string | null;
    pokemonName?: string | null;
    frontImageUrl?: string | null;
    backImageUrl?: string | null;
    /** Cents. */
    fmvPriceInUSD?: UsdCents | null;
    /** Cents. */
    buybackBaseValueInUsd?: UsdCents | null;
    tier?: string | null;
    grade?: string | null;
    gradingCompany?: string | null;
    year?: number | null;
}

/** The list comes back under `collection`, `cards` or `items`; read all three. */
export interface RenaissOwnedCardsResponse {
    collection?: RenaissOwnedCard[];
    cards?: RenaissOwnedCard[];
    items?: RenaissOwnedCard[];
    pagination?: Partial<RenaissPagination>;
}

export interface BuybackAuthorization {
    buybackIds: string[];
    token: string;
    /** 18-decimal USDT base units. */
    amount: UsdtBaseUnits;
}

export interface BuybackOffer {
    /** Card pack uuid; sent back as `cardPackId`. */
    packId: string;
    vendingMachineAddress: string;
    buybackAuthorization: BuybackAuthorization;
    /** Instant price, 18-decimal USDT base units. */
    buybackAmountInUsdt: UsdtBaseUnits;
    /** Cents. */
    buybackBaseValueInUsd?: UsdCents | null;
    /** ISO timestamp. */
    expiresAt?: string | null;
    tokenId: string;
    checkoutId?: string | null;
    settlementId?: string | null;
    /**
     * Card fields. Since 2026-10-13 the backend enriches the v2 offers with `name`, `tier`,
     * `frontImageUrl` / `imageUrl`, `packSlug` and `packName` when it can; `cardName` wins over
     * `name` and `frontImageUrl` over `imageUrl`. The apps fill a missing name or image from
     * `GET cards/:tokenId` (see `mergeOfferCardDetail`).
     */
    cardName?: string | null;
    /** v2 enriched card name; read through `getOfferCardName`. */
    name?: string | null;
    setName?: string | null;
    cardNumber?: string | null;
    tier?: string | null;
    frontImageUrl?: string | null;
    /** v2 enriched card image; read through `getOfferFrontImageUrl`. */
    imageUrl?: string | null;
    backImageUrl?: string | null;
    /** v2: name of the pack the card was pulled from. */
    packName?: string | null;
    /** v2: the same instant price as `buybackAmountInUsdt`, 18-decimal USDT base units. */
    amountInUsdt?: UsdtBaseUnits | null;
    /** v2: slug of the pack the card was pulled from. */
    packSlug?: string | null;
    /** v2: card pack uuid, the same value as `packId`. */
    cardPackId?: string | null;
    /** v2: always `null` so far; its unit is not documented yet, so nothing reads it. */
    buybackPercentage?: number | string | null;
}

export interface BuybackOffersResponse {
    offers?: BuybackOffer[];
    /** Older responses used `items`. */
    items?: BuybackOffer[];
    pagination?: Partial<RenaissOffsetPagination>;
}

export interface GachaUnsignedPullPayload {
    packId: string;
    builderCode: string;
    numOfTokens: number;
    /** 18-decimal USDT base units. */
    amountPerToken: UsdtBaseUnits;
    nonce: string;
    deadline: number;
}

/** Pass back to `gacha/pull/stream` verbatim; never modify or sign it on the client. */
export interface GachaPullPrepareResponse {
    permit2TypedData: Record<string, unknown>;
    unsignedPullPayload: GachaUnsignedPullPayload;
    [key: string]: unknown;
}

/** A normalized draw from the pull's resolved event (or its pull-history row). */
export interface GachaPullDraw {
    tokenId: string | null;
    checkoutId: string | null;
    settlementId: string | null;
    name: string | null;
    cardNumber: string | null;
    setName: string | null;
    tier: string | null;
    frontImageUrl: string | null;
    backImageUrl: string | null;
}

export interface GachaPullResult {
    draws: GachaPullDraw[];
    txHashes: string[];
    checkoutId: string | null;
}

export interface GachaBuybackResponse {
    /** 18-decimal USDT base units. */
    totalAmountInUsdt: UsdtBaseUnits;
    txHash: string;
}

/**
 * One upstream pull stream event as `GET gacha/pull/sessions/:sessionId` relays it: v2 names such as
 * `pull_started`, `payment_confirmed`, `draws_resolved`, `pull_failed`, or v3 names such as
 * `GACHA_V3_OPEN_PACK`, `GACHA_V3_DRAW_RESOLVED`. `data` is the upstream payload.
 */
export interface GachaStreamEvent {
    event: string;
    data: unknown;
}

/** `pending` → `opening` (the pack is opened on chain) → `resolved` or `failed`. */
export type GachaPullSessionStatus = 'pending' | 'opening' | 'resolved' | 'failed';

/**
 * `POST gacha/pull/stream` answers at once with the session id; `GET gacha/pull/sessions/:sessionId`
 * (JWT, kept 10 minutes) adds the events seen so far and, once `failed`, the reason in `error`
 * (`incomplete_stream`, `submission_unknown`, an upstream code or message).
 */
export interface GachaPullSession {
    sessionId: string;
    status: GachaPullSessionStatus;
    events?: GachaStreamEvent[] | null;
    error?: string | null;
}

/** What a collection cell needs, from an owned card or a buyback offer (see `toCollectionCard`). */
export interface CollectionCard {
    tokenId: string;
    name: string | null;
    setName: string | null;
    frontImageUrl: string | null;
    backImageUrl?: string | null;
    /** Cents. */
    buybackBaseValueInUsd: string | null;
    tier?: string | null;
}

/** One row of a Cards collection: the card and, while it is in its buyback window, its offer. */
export interface CollectionItem {
    /** Stable React key: `offer-<offer key>` or `card-<tokenId>`. */
    key: string;
    card: CollectionCard;
    offer: BuybackOffer | null;
}
