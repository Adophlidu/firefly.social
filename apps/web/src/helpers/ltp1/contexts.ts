import { isFiniteNumber, LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1/protocol.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';

/**
 * LTP-1 reader: turns a post's `ltp1.context` attribute into one typed context
 * (spec §6, §8.9). Accepts what the spec and the Android app publish, keeps only
 * the fields the UI relies on, and returns null for anything malformed or foreign.
 */

/** Spec §4.4 identity platforms. Android writes `twitter` for X; the reader maps it to `x`. */
export type Ltp1IdentityPlatform = 'firefly' | 'lens' | 'farcaster' | 'bluesky' | 'ens' | 'x';

export interface Ltp1CreatorIdentities {
    wallet: { senderWallet: string; ownerWallet?: string };
    identities?: { platform: Ltp1IdentityPlatform; id: string; name?: string; handle?: string };
}

/** Polymarket event summary (`data.market`); `id` is the numeric event id. */
export interface Ltp1PolymarketMarketInfo {
    id: string;
    slug: string;
    title: string;
    icon: string;
    version: string;
    gameId: string;
}

interface Ltp1PolymarketMarketContext {
    type: 'polymarket-market';
    /** `polymarket:event:<eventId>` */
    id: string;
    categories: string[];
    market: Ltp1PolymarketMarketInfo;
}

export interface Ltp1PolymarketTrade {
    conditionId: string;
    icon: string;
    outcome: string;
    outcomeIndex: number;
    price: number;
    /** Lowercase EVM address. */
    proxyWallet: string;
    side: string;
    size: number;
    /** Unix seconds. */
    timestamp: number;
    title: string;
    tokenId: string;
    transactionHash: string;
}

interface Ltp1PolymarketTradeContext {
    type: 'polymarket-trade';
    /** `polymarket:trade:<value>` */
    id: string;
    categories: string[];
    market: Ltp1PolymarketMarketInfo;
    trade: Ltp1PolymarketTrade;
    creatorIdentities?: Ltp1CreatorIdentities;
}

interface Ltp1SwapAsset {
    assetId: string;
    name: string;
    symbol: string;
    decimals: number;
    quantity: { raw: string; decimals: number; display: string };
}

interface Ltp1TokenSwapContext {
    type: 'token-swap';
    /** `eip155:<chainId>/tx:<hash>` */
    id: string;
    platform?: string;
    categories: string[];
    network: string;
    fromAsset: Ltp1SwapAsset;
    toAsset: Ltp1SwapAsset;
    side: string;
    txType: string;
    txHash: string;
    /** Decimal string in USD (spec §4.5 `usd_value`). */
    usdValue?: string;
    /** Unix seconds of the execution. */
    timestamp?: number;
    /** Spec §4.5 `data.platform`: execution chain + DEX/router/bridge address. */
    executionPlatform?: { chain: string; address: string };
    creatorIdentities?: Ltp1CreatorIdentities;
}

interface Ltp1HyperliquidPerpMarketContext {
    type: 'hyperliquid-perp-market';
    /** `hyperliquid:<env>:perp:<asset>` */
    id: string;
    categories: string[];
    /** Hyperliquid global perp asset index. */
    assetIndex: number;
    /** Raw coin name, e.g. `BTC` or `xyz:XYZ100`. */
    coin: string;
}

/**
 * The position change a perps fill made. Not in the LTP-1 spec (its validator
 * accepts the extra field); Android and web write it so readers need not guess
 * from `dir`, which cannot tell an increase or reduction from an open or close.
 */
export type Ltp1PerpTradeAction = 'open' | 'close' | 'increased' | 'reduced' | 'reversed';

const PERP_TRADE_ACTIONS: Readonly<Record<string, Ltp1PerpTradeAction>> = {
    open: 'open',
    close: 'close',
    increased: 'increased',
    reduced: 'reduced',
    reversed: 'reversed',
    flip: 'reversed',
};

interface Ltp1HyperliquidPerpTradeContext {
    type: 'hyperliquid-perp-trade';
    /** `hyperliquid:<env>:trade:<txHash>` */
    id: string;
    categories: string[];
    marketId: string;
    coin: string;
    /** Lowercase EVM address of the trading account. */
    user: string;
    tid: string;
    oid: string;
    side: string;
    dir: string;
    /** Decimal strings kept verbatim to preserve precision. */
    px: string;
    sz: string;
    fee: string;
    feeToken: string;
    closedPnl: string;
    priceQuote: string;
    /** Unix seconds. */
    time: number;
    leverage?: number;
    /** Normalised `data.action`; absent when missing or unknown. */
    action?: Ltp1PerpTradeAction;
    txHash: string;
    creatorIdentities?: Ltp1CreatorIdentities;
}

interface Ltp1OnchainAssetContext {
    type: 'onchain-asset';
    id: string;
    categories: string[];
    network: string;
    asset: {
        kind: 'native' | 'fungible-token' | 'nft' | 'collection';
        standard: string;
        assetId: string;
        name: string;
        symbol?: string;
        decimals?: number;
    };
}

/** One parsed context; narrow with `Extract<Ltp1Context, { type: '…' }>`. */
export type Ltp1Context =
    | Ltp1PolymarketMarketContext
    | Ltp1PolymarketTradeContext
    | Ltp1TokenSwapContext
    | Ltp1HyperliquidPerpMarketContext
    | Ltp1HyperliquidPerpTradeContext
    | Ltp1OnchainAssetContext;

type JsonRecord = Record<string, unknown>;

const EVM_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const LOWERCASE_EVM_ADDRESS_PATTERN = /^0x[0-9a-f]{40}$/;
const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;
const ZERO_TX_HASH_PATTERN = /^0x0{64}$/;
const POLYMARKET_EVENT_ID_PATTERN = /^[1-9][0-9]*$/;
const DECIMAL_STRING_PATTERN = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;
const USD_VALUE_PATTERN = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/;
const UNSIGNED_INTEGER_STRING_PATTERN = /^(0|[1-9][0-9]*)$/;
/** EVM address component of an asset id (`eip155:<chain>/erc20:<address>`, also erc721/erc1155). */
const EVM_ASSET_ADDRESS_PATTERN = /^eip155:[1-9][0-9]*\/(?:erc20|erc721|erc1155):(0x[0-9a-fA-F]{40})/;
const IDENTITY_PLATFORMS: readonly Ltp1IdentityPlatform[] = ['firefly', 'lens', 'farcaster', 'bluesky', 'ens', 'x'];

function isRecord(value: unknown): value is JsonRecord {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0;
}

function optionalString(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function stringArray(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/** Spec §5.5: consumers MUST reject mixed-case EVM addresses rather than rewrite them. */
function isLowercaseEvmAddress(value: unknown): value is string {
    return typeof value === 'string' && LOWERCASE_EVM_ADDRESS_PATTERN.test(value);
}

function hasLowercaseEvmComponent(assetId: string): boolean {
    const address = EVM_ASSET_ADDRESS_PATTERN.exec(assetId)?.[1];
    return address === undefined || LOWERCASE_EVM_ADDRESS_PATTERN.test(address);
}

function isDecimalString(value: unknown): value is string {
    return typeof value === 'string' && DECIMAL_STRING_PATTERN.test(value);
}

function parseWalletAddress(value: unknown): string | null {
    if (!isNonEmptyString(value)) return null;
    if (EVM_ADDRESS_PATTERN.test(value) && !LOWERCASE_EVM_ADDRESS_PATTERN.test(value)) return null;
    return value;
}

function parseIdentity(value: unknown): Ltp1CreatorIdentities['identities'] | undefined {
    if (!isRecord(value) || typeof value.platform !== 'string' || !isNonEmptyString(value.id)) return undefined;
    // Android interop (ADR 0012 §4): Android writes `twitter`; the spec (§4.4) says `x`.
    const platform = value.platform === 'twitter' ? 'x' : value.platform;
    if (!IDENTITY_PLATFORMS.includes(platform as Ltp1IdentityPlatform)) return undefined;
    const handle = isNonEmptyString(value.handle) ? value.handle.replace(/^@/, '') : undefined;
    return {
        platform: platform as Ltp1IdentityPlatform,
        id: value.id,
        ...(isNonEmptyString(value.name) ? { name: value.name } : {}),
        ...(handle ? { handle } : {}),
    };
}

/** A malformed `creatorIdentities` is dropped on its own; it never rejects the trade. */
function parseCreatorIdentities(value: unknown): Ltp1CreatorIdentities | undefined {
    if (!isRecord(value) || !isRecord(value.wallet)) return undefined;
    const senderWallet = parseWalletAddress(value.wallet.senderWallet);
    if (!senderWallet) return undefined;
    const ownerWallet =
        value.wallet.ownerWallet === undefined ? undefined : parseWalletAddress(value.wallet.ownerWallet);
    if (ownerWallet === null) return undefined;
    const identities = parseIdentity(value.identities);
    return {
        wallet: { senderWallet, ...(ownerWallet ? { ownerWallet } : {}) },
        ...(identities ? { identities } : {}),
    };
}

function parsePolymarketMarketInfo(value: unknown): Ltp1PolymarketMarketInfo | null {
    if (!isRecord(value) || typeof value.id !== 'string' || !POLYMARKET_EVENT_ID_PATTERN.test(value.id)) return null;
    return {
        id: value.id,
        slug: optionalString(value.slug),
        title: optionalString(value.title),
        icon: optionalString(value.icon),
        version: optionalString(value.version),
        gameId: optionalString(value.gameId),
    };
}

function parsePolymarketMarket(context: JsonRecord): Ltp1PolymarketMarketContext | null {
    if (!isRecord(context.data)) return null;
    const market = parsePolymarketMarketInfo(context.data.market);
    if (!market || context.id !== `polymarket:event:${market.id}`) return null;
    return { type: 'polymarket-market', id: context.id, categories: stringArray(context.categories), market };
}

function parsePolymarketTrade(context: JsonRecord): Ltp1PolymarketTradeContext | null {
    if (!isNonEmptyString(context.id) || !context.id.startsWith('polymarket:trade:')) return null;
    if (!isRecord(context.data) || !isRecord(context.data.trade)) return null;
    const market = parsePolymarketMarketInfo(context.data.market);
    const trade = context.data.trade;
    if (!market || !isLowercaseEvmAddress(trade.proxy_wallet)) return null;
    if (![trade.outcome_index, trade.price, trade.size, trade.timestamp].every(isFiniteNumber)) return null;
    const creatorIdentities = parseCreatorIdentities(context.creatorIdentities);
    return {
        type: 'polymarket-trade',
        id: context.id,
        categories: stringArray(context.categories),
        market,
        trade: {
            conditionId: optionalString(trade.condition_id),
            icon: optionalString(trade.icon),
            outcome: optionalString(trade.outcome),
            outcomeIndex: trade.outcome_index as number,
            price: trade.price as number,
            proxyWallet: trade.proxy_wallet,
            side: optionalString(trade.side),
            size: trade.size as number,
            timestamp: trade.timestamp as number,
            title: optionalString(trade.title),
            tokenId: optionalString(trade.token_id),
            transactionHash: optionalString(trade.transaction_hash),
        },
        ...(creatorIdentities ? { creatorIdentities } : {}),
    };
}

function parseSwapAsset(value: unknown): Ltp1SwapAsset | null {
    if (!isRecord(value) || !isNonEmptyString(value.assetId) || !hasLowercaseEvmComponent(value.assetId)) return null;
    if (typeof value.name !== 'string' || typeof value.symbol !== 'string') return null;
    if (!isRecord(value.quantity) || typeof value.quantity.raw !== 'string') return null;
    if (!UNSIGNED_INTEGER_STRING_PATTERN.test(value.quantity.raw)) return null;
    // Android interop (ADR 0012 §4): Android writes `decimals: 0` on the asset when unknown and keeps the real value on the quantity.
    const quantityDecimals = value.quantity.decimals;
    const decimals = Number.isInteger(value.decimals) && value.decimals !== 0 ? value.decimals : quantityDecimals;
    if (!Number.isInteger(decimals) || (decimals as number) < 0 || (decimals as number) > 255) return null;
    return {
        assetId: value.assetId,
        name: value.name,
        symbol: value.symbol,
        decimals: decimals as number,
        quantity: {
            raw: value.quantity.raw,
            decimals: decimals as number,
            display: isDecimalString(value.quantity.display) ? value.quantity.display : '',
        },
    };
}

function parseTokenSwap(context: JsonRecord): Ltp1TokenSwapContext | null {
    if (!isNonEmptyString(context.id) || !isNonEmptyString(context.network) || !isRecord(context.data)) return null;
    const data = context.data;
    const fromAsset = parseSwapAsset(data.fromAsset);
    const toAsset = parseSwapAsset(data.toAsset);
    if (!fromAsset || !toAsset) return null;
    // Android interop (ADR 0012 §4): Android writes `timestamp: 0` and `platform: {}` when unknown; both mean "absent".
    const timestamp =
        Number.isSafeInteger(data.timestamp) && (data.timestamp as number) > 0 ? data.timestamp : undefined;
    const executionPlatform =
        isRecord(data.platform) && isNonEmptyString(data.platform.chain) && isNonEmptyString(data.platform.address)
            ? { chain: data.platform.chain, address: data.platform.address }
            : undefined;
    const creatorIdentities = parseCreatorIdentities(context.creatorIdentities);
    return {
        type: 'token-swap',
        id: context.id,
        ...(isNonEmptyString(context.platform) ? { platform: context.platform } : {}),
        categories: stringArray(context.categories),
        network: context.network,
        fromAsset,
        toAsset,
        side: optionalString(data.side),
        txType: optionalString(data.txType),
        txHash: optionalString(data.txHash),
        ...(typeof data.usd_value === 'string' && USD_VALUE_PATTERN.test(data.usd_value)
            ? { usdValue: data.usd_value }
            : {}),
        ...(timestamp !== undefined ? { timestamp: timestamp as number } : {}),
        ...(executionPlatform ? { executionPlatform } : {}),
        ...(creatorIdentities ? { creatorIdentities } : {}),
    };
}

function parsePerpsMarketFields(value: unknown): { assetIndex: number; coin: string } | null {
    if (!isRecord(value) || !Number.isSafeInteger(value.asset) || (value.asset as number) < 0) return null;
    if (!isRecord(value.market) || !isNonEmptyString(value.market.name)) return null;
    return { assetIndex: value.asset as number, coin: value.market.name };
}

/**
 * The spec puts `asset`/`market` in an untyped companion right after the typed
 * object (§8.9.5); Android puts them on the typed object. The companion wins.
 * Android interop (ADR 0012 §4): the typed-object fallback reads Android's layout.
 */
function parseHyperliquidPerpMarket(context: JsonRecord, companion: unknown): Ltp1HyperliquidPerpMarketContext | null {
    if (!isNonEmptyString(context.id)) return null;
    const isUntypedCompanion = isRecord(companion) && !('type' in companion) && !('id' in companion);
    const fields = (isUntypedCompanion ? parsePerpsMarketFields(companion) : null) ?? parsePerpsMarketFields(context);
    if (!fields) return null;
    const match = /^hyperliquid:(mainnet|testnet):perp:(0|[1-9][0-9]*)$/.exec(context.id);
    if (!match || Number(match[2]) !== fields.assetIndex) return null;
    return { type: 'hyperliquid-perp-market', id: context.id, categories: stringArray(context.categories), ...fields };
}

function parseHyperliquidPerpTrade(context: JsonRecord): Ltp1HyperliquidPerpTradeContext | null {
    if (!isNonEmptyString(context.id) || !isRecord(context.data)) return null;
    const data = context.data;
    if (typeof data.txHash !== 'string' || !TX_HASH_PATTERN.test(data.txHash)) return null;
    if (ZERO_TX_HASH_PATTERN.test(data.txHash)) return null;
    const match = /^hyperliquid:(mainnet|testnet):trade:/.exec(context.id);
    if (!match || context.id !== `hyperliquid:${match[1]}:trade:${data.txHash.toLowerCase()}`) return null;
    if (!isNonEmptyString(data.coin) || !isLowercaseEvmAddress(data.user)) return null;
    if (![data.px, data.sz].every(isDecimalString)) return null;
    if (typeof data.time !== 'string' || !UNSIGNED_INTEGER_STRING_PATTERN.test(data.time)) return null;
    const time = Number(data.time);
    if (!Number.isSafeInteger(time)) return null;
    // Android interop (ADR 0012 §4): Android writes `leverage: 0` when unknown; the spec only allows positive values.
    const leverage = isFiniteNumber(data.leverage) && data.leverage > 0 ? data.leverage : undefined;
    const creatorIdentities = parseCreatorIdentities(context.creatorIdentities);
    const action = typeof data.action === 'string' ? PERP_TRADE_ACTIONS[data.action.trim().toLowerCase()] : undefined;
    return {
        type: 'hyperliquid-perp-trade',
        id: context.id,
        categories: stringArray(context.categories),
        marketId: optionalString(data.marketId),
        coin: data.coin,
        user: data.user,
        tid: optionalString(data.tid),
        oid: optionalString(data.oid),
        side: optionalString(data.side),
        dir: optionalString(data.dir),
        px: data.px as string,
        sz: data.sz as string,
        fee: isDecimalString(data.fee) ? data.fee : '',
        feeToken: optionalString(data.feeToken),
        closedPnl: isDecimalString(data.closedPnl) ? data.closedPnl : '',
        priceQuote: optionalString(data.priceQuote),
        time,
        ...(leverage !== undefined ? { leverage } : {}),
        ...(action ? { action } : {}),
        txHash: data.txHash.toLowerCase(),
        ...(creatorIdentities ? { creatorIdentities } : {}),
    };
}

const ASSET_KINDS = ['native', 'fungible-token', 'nft', 'collection'] as const;

function parseOnchainAsset(context: JsonRecord): Ltp1OnchainAssetContext | null {
    if (!isRecord(context.data) || !isRecord(context.data.asset) || !isNonEmptyString(context.network)) return null;
    const asset = context.data.asset;
    if (!isNonEmptyString(asset.assetId) || context.id !== asset.assetId) return null;
    if (!hasLowercaseEvmComponent(asset.assetId)) return null;
    const kind = ASSET_KINDS.find((item) => item === asset.kind);
    if (!kind || !isNonEmptyString(asset.standard) || !isNonEmptyString(asset.name)) return null;
    const isFungible = kind === 'native' || kind === 'fungible-token';
    const decimals = asset.decimals;
    if (isFungible && (!Number.isInteger(decimals) || (decimals as number) < 0 || (decimals as number) > 255)) {
        return null;
    }
    return {
        type: 'onchain-asset',
        id: asset.assetId,
        categories: stringArray(context.categories),
        network: context.network,
        asset: {
            kind,
            standard: asset.standard,
            assetId: asset.assetId,
            name: asset.name,
            ...(isNonEmptyString(asset.symbol) ? { symbol: asset.symbol } : {}),
            ...(isFungible ? { decimals: decimals as number } : {}),
        },
    };
}

function parseFirstContext(contexts: unknown[]): Ltp1Context | null {
    const [context, next] = contexts;
    if (!isRecord(context)) return null;

    switch (context.type) {
        case 'polymarket-market':
            return parsePolymarketMarket(context);
        case 'polymarket-trade':
            return parsePolymarketTrade(context);
        case 'token-swap':
            return parseTokenSwap(context);
        case 'hyperliquid-perp-market':
            return parseHyperliquidPerpMarket(context, next);
        case 'hyperliquid-perp-trade':
            return parseHyperliquidPerpTrade(context);
        case 'onchain-asset':
            return parseOnchainAsset(context);
        default:
            return null;
    }
}

/** `side` decides buy / sell like Android; a `bridge` txType is a bridge whatever the side. */
export function resolveLtp1SwapKind(context: Pick<Ltp1TokenSwapContext, 'side' | 'txType'>) {
    if (context.txType.toLowerCase() === 'bridge') return 'bridge' as const;
    const side = context.side.toLowerCase();
    if (side === 'buy') return 'buy' as const;
    if (side === 'sell') return 'sell' as const;
    return 'swap' as const;
}

/**
 * Read the first LTP-1 context of a post from its `attributes[]`. Matches the
 * attribute by key only (the Lens API may omit `type`, see `readFireflyPosition`)
 * and never throws: a foreign or malformed envelope returns null.
 */
export function readLtp1Context(attributes?: MetadataAttribute[] | null): Ltp1Context | null {
    const raw = attributes?.find((attribute) => attribute.key === LTP1_CONTEXT_ATTRIBUTE_KEY)?.value;
    if (typeof raw !== 'string' || !raw) return null;

    let envelope: unknown;
    try {
        envelope = JSON.parse(raw);
    } catch {
        return null;
    }

    if (!isRecord(envelope) || envelope.version !== '1.0' || !Array.isArray(envelope.contexts)) return null;
    if (envelope.contexts.length === 0 || envelope.contexts.length > 8) return null;
    return parseFirstContext(envelope.contexts);
}
