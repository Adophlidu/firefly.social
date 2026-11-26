import { buildOrbComposePayload, isValidDirectItemKey, type Lpt1PositionInput } from '#/helpers/lpt1.js';
import {
    assembleLtp1Tags,
    isFiniteNumber,
    LTP1_CATEGORY_DERIVATIVES_TAG,
    LTP1_CATEGORY_PERPETUALS_TAG,
    LTP1_MAX_TAGS,
    LTP1_NETWORK_HYPERLIQUID_TAGS,
    LTP1_PLATFORM_HYPERLIQUID_TAG,
    LTP1_ROOT_TAG,
    LTP1_SOLANA_ASSET_NAMESPACE,
    LTP1_SOLANA_NETWORK,
    ltp1ContextAttribute,
    ltp1Digest,
    type Ltp1DigestKind,
    ltp1LabelTag,
    ltp1NetworkTag,
    ltp1PerpsEntityTag,
    ltp1PerpsEntityTags,
    ltp1PerpsMarketId,
    type OrbCommentMetadataPayload,
} from '#/helpers/ltp1.js';
import type {
    Ltp1CreatorIdentities,
    Ltp1IdentityPlatform,
    Ltp1PerpTradeAction,
    Ltp1PolymarketMarketInfo,
    Ltp1PolymarketTrade,
} from '#/helpers/ltp1Contexts.js';

/**
 * LTP-1 producers for the context types web did not publish before:
 * `polymarket-market`, `polymarket-trade`, `hyperliquid-perp-trade` and
 * `token-swap` (spec §4.3–§4.8, §5, §8.9). Every producer validates its input
 * and throws instead of emitting a set the protocol's validators would reject.
 */

const POLYMARKET_EVENT_ID_PATTERN = /^[1-9][0-9]*$/;
const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;
const ZERO_TX_HASH_PATTERN = /^0x0{64}$/;
const EVM_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const CHAIN_ID_PATTERN = /^[1-9][0-9]*$/;
const DECIMAL_STRING_PATTERN = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;
const USD_VALUE_PATTERN = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/;
const UNSIGNED_INTEGER_STRING_PATTERN = /^(0|[1-9][0-9]*)$/;
const CATEGORY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FIREFLY_UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IDENTITY_PLATFORMS: readonly Ltp1IdentityPlatform[] = ['firefly', 'lens', 'farcaster', 'bluesky', 'ens', 'x'];
/** Polygon PoS: the chain every Polymarket trade settles on. */
const POLYMARKET_CHAIN_ID = 137;

const LTP1_TYPE_POLYMARKET_MARKET_TAG = 'ltp1/type/polymarket-market';
const LTP1_TYPE_POLYMARKET_TRADE_TAG = 'ltp1/type/polymarket-trade';
const LTP1_TYPE_HYPERLIQUID_PERP_TRADE_TAG = 'ltp1/type/hyperliquid-perp-trade';
const LTP1_TYPE_TOKEN_SWAP_TAG = 'ltp1/type/token-swap';
const LTP1_PLATFORM_POLYMARKET_TAG = 'ltp1/platform/polymarket';

function fail(message: string): never {
    throw new Error(`LTP-1: ${message}`);
}

function assertNonEmpty(value: string, field: string): string {
    if (!value.trim()) fail(`${field} is required`);
    return value;
}

/** Spec §5.5: EVM addresses are lowercased before they enter a context or a digest. */
function normalizeEvmAddress(address: string, field: string): string {
    if (!EVM_ADDRESS_PATTERN.test(address)) fail(`${field} is not an EVM address: "${address}"`);
    return address.toLowerCase();
}

function normalizeTxHash(txHash: string, field: string): string {
    if (!TX_HASH_PATTERN.test(txHash) || ZERO_TX_HASH_PATTERN.test(txHash)) {
        fail(`${field} must be a complete nonzero 0x-prefixed 32-byte hash`);
    }
    return txHash.toLowerCase();
}

function assertUnixSeconds(value: number, field: string): number {
    if (!Number.isSafeInteger(value) || value < 0) fail(`${field} must be non-negative integer Unix seconds`);
    return value;
}

function assertDecimalString(value: string, field: string): string {
    if (!DECIMAL_STRING_PATTERN.test(value)) fail(`${field} must be a decimal string: "${value}"`);
    return value;
}

/** `ltp1/category/<path>` for every ancestor of every category (spec §4: keep category ancestors). */
function ltp1CategoryTags(categories: readonly string[]): string[] {
    return categories.flatMap((category) => {
        if (!CATEGORY_PATTERN.test(category)) fail(`invalid category "${category}"`);
        const segments = category.split('/');
        return segments.map((_, index) => `ltp1/category/${segments.slice(0, index + 1).join('/')}`);
    });
}

function ltp1PlatformTag(platform: string): string {
    if (!SLUG_PATTERN.test(platform)) fail(`invalid platform "${platform}"`);
    return `ltp1/platform/${platform}`;
}

async function ltp1DigestTag(prefix: string, kind: Ltp1DigestKind, id: string) {
    return `${prefix}${await ltp1Digest(kind, id)}`;
}

/** Spec §5.2: the Polymarket event id is a canonical positive decimal string (never via Number). */
export function isLtp1PolymarketEventId(eventId: string): boolean {
    return POLYMARKET_EVENT_ID_PATTERN.test(eventId);
}

/** `ltp1/entity/<digest of polymarket:event:<eventId>>` (spec §5.3 vector: 31552 → `gbqlsexq…`). */
export async function ltp1PolymarketEventEntityTag(eventId: string): Promise<string> {
    if (!isLtp1PolymarketEventId(eventId)) fail(`Polymarket event id must be a canonical decimal string: "${eventId}"`);
    return ltp1DigestTag('ltp1/entity/', 'entity', `polymarket:event:${eventId}`);
}

// ---- creatorIdentities (spec §4.4) --------------------------------------------------

/** Lowercase EVM wallets; other chains keep their case. */
function normalizeWallet(address: string, field: string): string {
    assertNonEmpty(address, field);
    return EVM_ADDRESS_PATTERN.test(address) ? address.toLowerCase() : address;
}

function buildCreatorIdentities(input: Ltp1CreatorIdentities): Ltp1CreatorIdentities {
    const senderWallet = normalizeWallet(input.wallet.senderWallet, 'creatorIdentities.wallet.senderWallet');
    const ownerWallet =
        input.wallet.ownerWallet === undefined
            ? undefined
            : normalizeWallet(input.wallet.ownerWallet, 'creatorIdentities.wallet.ownerWallet');
    const identity = input.identities;
    if (identity) {
        if (!IDENTITY_PLATFORMS.includes(identity.platform)) fail(`unsupported identity platform ${identity.platform}`);
        assertNonEmpty(identity.id, 'creatorIdentities.identities.id');
        if (identity.platform === 'firefly' && !FIREFLY_UUID_V4_PATTERN.test(identity.id)) {
            fail('a Firefly identity id must be a UUID v4');
        }
        if ((identity.platform === 'farcaster' || identity.platform === 'x') && !CHAIN_ID_PATTERN.test(identity.id)) {
            fail(`a ${identity.platform} identity id must be a positive decimal string`);
        }
    }
    const handle = identity?.handle?.replace(/^@/, '');
    return {
        wallet: { senderWallet, ...(ownerWallet ? { ownerWallet } : {}) },
        ...(identity
            ? {
                  identities: {
                      platform: identity.platform,
                      id:
                          identity.platform === 'lens' && EVM_ADDRESS_PATTERN.test(identity.id)
                              ? identity.id.toLowerCase()
                              : identity.id,
                      ...(identity.name?.trim() ? { name: identity.name } : {}),
                      ...(handle?.trim() ? { handle } : {}),
                  },
              }
            : {}),
    };
}

// ---- polymarket-market + polymarket-trade (spec §5.1–§5.3, §8.9.1–§8.9.2) ----------

/** The Polymarket event a market or trade post is about (`data.market`, spec §6). */
export interface Ltp1PolymarketEventInput {
    /** Gamma `event.id` — NOT a child market id, conditionId or token id. */
    eventId: string;
    slug: string;
    title: string;
    icon: string;
    /** Polymarket market protocol version, e.g. `v1` / `v2`. */
    version: string;
    /** Sports game id, or `''`. */
    gameId: string;
    /** Context categories; defaults to `['prediction-market']` (what Android publishes). */
    categories?: string[];
}

function polymarketMarketInfo(event: Ltp1PolymarketEventInput): Ltp1PolymarketMarketInfo {
    if (!isLtp1PolymarketEventId(event.eventId)) {
        fail(`Polymarket event id must be a canonical decimal string: "${event.eventId}"`);
    }
    return {
        id: event.eventId,
        slug: event.slug,
        title: event.title,
        icon: event.icon,
        version: event.version,
        gameId: event.gameId,
    };
}

/** Polymarket event post: entity + type + category/platform tags, one `polymarket-market` context. */
export async function buildLtp1PolymarketMarketPayload(
    event: Ltp1PolymarketEventInput,
): Promise<OrbCommentMetadataPayload> {
    const market = polymarketMarketInfo(event);
    const categories = event.categories ?? ['prediction-market'];
    return {
        lpt1Tags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            ...ltp1CategoryTags(categories),
            await ltp1PolymarketEventEntityTag(market.id),
            LTP1_PLATFORM_POLYMARKET_TAG,
            LTP1_TYPE_POLYMARKET_MARKET_TAG,
        ]),
        lpt1Attributes: [
            ltp1ContextAttribute({
                version: '1.0',
                contexts: [
                    {
                        type: 'polymarket-market',
                        id: `polymarket:event:${market.id}`,
                        platform: 'polymarket',
                        categories,
                        data: { market },
                    },
                ],
            }),
        ],
    };
}

export interface Ltp1PolymarketTradeInput {
    event: Ltp1PolymarketEventInput;
    trade: Ltp1PolymarketTrade;
    creatorIdentities?: Ltp1CreatorIdentities;
}

/**
 * Polymarket execution post. The trade tag digests the context id
 * (`polymarket:trade:<txHash>`) and the transaction tag digests the Polygon
 * transaction id (`eip155:137/tx:<txHash>`), as the Android producer does; the
 * spec's §8.9.2 lists both tags explicitly without a derivation.
 */
export async function buildLtp1PolymarketTradePayload({
    event,
    trade,
    creatorIdentities,
}: Ltp1PolymarketTradeInput): Promise<OrbCommentMetadataPayload> {
    const market = polymarketMarketInfo(event);
    const categories = event.categories ?? ['prediction-market'];
    const transactionHash = normalizeTxHash(trade.transactionHash, 'trade.transactionHash');
    const proxyWallet = normalizeEvmAddress(trade.proxyWallet, 'trade.proxyWallet');
    for (const [field, value] of Object.entries({
        outcomeIndex: trade.outcomeIndex,
        price: trade.price,
        size: trade.size,
    })) {
        if (!isFiniteNumber(value)) fail(`trade.${field} must be a finite number`);
    }

    assertUnixSeconds(trade.timestamp, 'trade.timestamp');
    const identities = creatorIdentities ? buildCreatorIdentities(creatorIdentities) : undefined;
    if (identities && identities.wallet.senderWallet !== proxyWallet) {
        fail('creatorIdentities.wallet.senderWallet must equal trade.proxyWallet');
    }

    const id = `polymarket:trade:${transactionHash}`;
    return {
        lpt1Tags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            ...ltp1CategoryTags(categories),
            await ltp1PolymarketEventEntityTag(market.id),
            `ltp1/network/${POLYMARKET_CHAIN_ID}`,
            LTP1_PLATFORM_POLYMARKET_TAG,
            await ltp1DigestTag('ltp1/trade/', 'trade', id),
            await ltp1DigestTag(
                'ltp1/transaction/',
                'transaction',
                `eip155:${POLYMARKET_CHAIN_ID}/tx:${transactionHash}`,
            ),
            LTP1_TYPE_POLYMARKET_TRADE_TAG,
        ]),
        lpt1Attributes: [
            ltp1ContextAttribute({
                version: '1.0',
                contexts: [
                    {
                        type: 'polymarket-trade',
                        id,
                        platform: 'polymarket',
                        categories,
                        data: {
                            market,
                            trade: {
                                condition_id: trade.conditionId.toLowerCase(),
                                icon: trade.icon,
                                outcome: trade.outcome,
                                outcome_index: trade.outcomeIndex,
                                price: trade.price,
                                proxy_wallet: proxyWallet,
                                side: trade.side,
                                size: trade.size,
                                timestamp: trade.timestamp,
                                title: trade.title,
                                token_id: trade.tokenId,
                                transaction_hash: transactionHash,
                            },
                        },
                        ...(identities ? { creatorIdentities: identities } : {}),
                    },
                ],
            }),
        ],
    };
}

/**
 * Polymarket event comment: the LTP-1 `polymarket-market` post PLUS the legacy
 * `lpt1/*` tags and position attributes, so iOS/Orb (which only read `lpt1`)
 * keep finding and badging web comments. LTP-1 tags come first, sorted; the
 * legacy block keeps its own order because the iOS reader needs its position
 * tags contiguous. Without an `event` (no canonical event id) only the legacy
 * payload is produced.
 *
 * The legacy half is best effort: a slug longer than an `lpt1` item key allows
 * (40 chars) has no legacy tags at all, and when the combined set would pass the
 * 20-tag budget the position block goes first, then the whole legacy block. The
 * LTP-1 post alone is still a valid Take, so neither case stops the publish.
 */
export async function buildPolymarketEventCommentPayload({
    eventSlug,
    event,
    position,
}: {
    eventSlug: string;
    event?: Ltp1PolymarketEventInput | null;
    position?: Lpt1PositionInput | null;
}): Promise<OrbCommentMetadataPayload> {
    if (!event) return buildOrbComposePayload({ eventSlug, position });

    const ltp1 = await buildLtp1PolymarketMarketPayload(event);
    if (!isValidDirectItemKey(eventSlug)) return ltp1;

    const legacyCandidates = position ? [position, null] : [null];
    for (const candidate of legacyCandidates) {
        const legacy = buildOrbComposePayload({ eventSlug, position: candidate });
        const lpt1Tags = [...ltp1.lpt1Tags, ...legacy.lpt1Tags];
        if (lpt1Tags.length > LTP1_MAX_TAGS) continue;
        return {
            lpt1Tags,
            lpt1Attributes: [...(ltp1.lpt1Attributes ?? []), ...(legacy.lpt1Attributes ?? [])],
        };
    }

    return ltp1;
}

// ---- hyperliquid-perp-trade (spec §4.6–§4.8, §8.9.8) -------------------------------

const PERP_TRADE_ACTIONS: readonly Ltp1PerpTradeAction[] = ['open', 'close', 'increased', 'reduced', 'reversed'];

export interface Ltp1PerpTradeInput {
    /** Raw Hyperliquid coin name, e.g. `BTC` or `xyz:XYZ100`. */
    coin: string;
    /** Hyperliquid global perp asset index (`hlCoinIndex`). */
    assetIndex: number;
    /** Trading account; lowercased. */
    user: string;
    tid: string;
    oid: string;
    side: 'A' | 'B';
    dir: string;
    px: string;
    sz: string;
    /** Execution time in Unix SECONDS (convert ms with `Math.floor(ms / 1000)`). */
    time: number;
    fee: string;
    feeToken: string;
    closedPnl: string;
    /** Leverage configured at trade time; omit when unknown. */
    leverage?: number;
    /** The position change (Android's `action`, outside the spec); omit when unknown. */
    action?: Ltp1PerpTradeAction;
    /** Complete nonzero backend transaction hash. */
    txHash: string;
    creatorIdentities?: Ltp1CreatorIdentities;
}

/**
 * Perps execution post: trade digest + both perps entity tags (digest and raw
 * coin) + both network spellings, so it lands in the market's feed on web and Android.
 */
export async function buildLtp1PerpTradePayload(input: Ltp1PerpTradeInput): Promise<OrbCommentMetadataPayload> {
    if (!Number.isSafeInteger(input.assetIndex) || input.assetIndex < 0)
        fail('assetIndex must be a non-negative integer');
    assertNonEmpty(input.coin, 'coin');
    const txHash = normalizeTxHash(input.txHash, 'txHash');
    const user = normalizeEvmAddress(input.user, 'user');
    for (const [field, value] of Object.entries({
        px: input.px,
        sz: input.sz,
        fee: input.fee,
        closedPnl: input.closedPnl,
    })) {
        assertDecimalString(value, field);
    }

    for (const [field, value] of Object.entries({ tid: input.tid, oid: input.oid })) {
        if (!UNSIGNED_INTEGER_STRING_PATTERN.test(value)) fail(`${field} must be an unsigned decimal string`);
    }

    assertUnixSeconds(input.time, 'time');
    if (input.leverage !== undefined && (!isFiniteNumber(input.leverage) || input.leverage <= 0)) {
        fail('leverage must be a finite number greater than 0');
    }
    if (input.action !== undefined && !PERP_TRADE_ACTIONS.includes(input.action)) {
        fail(`action must be one of ${PERP_TRADE_ACTIONS.join(', ')}`);
    }
    const identities = input.creatorIdentities ? buildCreatorIdentities(input.creatorIdentities) : undefined;
    if (identities && identities.wallet.senderWallet !== user) {
        fail('creatorIdentities.wallet.senderWallet must equal user');
    }

    const id = `hyperliquid:mainnet:trade:${txHash}`;
    const entityDigestTag = await ltp1PerpsEntityTag(input.assetIndex);
    return {
        lpt1Tags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            LTP1_CATEGORY_DERIVATIVES_TAG,
            LTP1_CATEGORY_PERPETUALS_TAG,
            ...ltp1PerpsEntityTags(entityDigestTag, input.coin),
            ...LTP1_NETWORK_HYPERLIQUID_TAGS,
            LTP1_PLATFORM_HYPERLIQUID_TAG,
            await ltp1DigestTag('ltp1/trade/', 'trade', id),
            LTP1_TYPE_HYPERLIQUID_PERP_TRADE_TAG,
        ]),
        lpt1Attributes: [
            ltp1ContextAttribute({
                version: '1.0',
                contexts: [
                    {
                        type: 'hyperliquid-perp-trade',
                        id,
                        platform: 'hyperliquid',
                        categories: ['derivatives/perpetuals'],
                        data: {
                            marketId: ltp1PerpsMarketId(input.assetIndex),
                            asset: String(input.assetIndex),
                            coin: input.coin,
                            user,
                            tid: input.tid,
                            oid: input.oid,
                            side: input.side,
                            dir: input.dir,
                            px: input.px,
                            sz: input.sz,
                            time: String(input.time),
                            priceQuote: 'iso4217:USD',
                            fee: input.fee,
                            feeToken: input.feeToken,
                            closedPnl: input.closedPnl,
                            // The spec allows fractional leverage, but Android decodes it into an
                            // Int and would drop the whole Take; Hyperliquid leverage is integral anyway.
                            ...(input.leverage !== undefined && Number.isInteger(input.leverage)
                                ? { leverage: input.leverage }
                                : {}),
                            ...(input.action ? { action: input.action } : {}),
                            txHash,
                        },
                        ...(identities ? { creatorIdentities: identities } : {}),
                    },
                ],
            }),
        ],
    };
}

// ---- token-swap (spec §4.3, §4.5, §8.9.4, §8.9.15–§8.9.19) -------------------------

export interface Ltp1SwapAssetInput {
    /** Canonical asset id: `eip155:<chain>/erc20:<address>`, `…/slip44:<coin>`, or a Solana `…/token:<mint>`. */
    assetId: string;
    name: string;
    symbol: string;
    decimals: number;
    /** Integer amount in base units. */
    rawQuantity: string;
    /** Human-readable decimal amount. */
    displayQuantity: string;
}

export interface Ltp1TokenSwapInput {
    /** EVM chain the transaction executed on. */
    chainId: number;
    txHash: string;
    /** `defi/swap` or `defi/bridge` (spec §8.9.15–§8.9.16). */
    category: 'swap' | 'bridge';
    /** Platform slug, e.g. `uniswap-v3`, `across`; omitted when unknown. */
    platform?: string;
    fromAsset: Ltp1SwapAssetInput;
    toAsset: Ltp1SwapAssetInput;
    side: string;
    txType: string;
    /** Spec §4.5 snapshot fields; omit when unknown. */
    usdValue?: string;
    /** Execution time in Unix seconds. */
    timestamp?: number;
    executionPlatform?: { address: string };
    creatorIdentities?: Ltp1CreatorIdentities;
}

const EVM_ERC20_ASSET_ID_PATTERN = /^(eip155:[1-9][0-9]*)\/erc20:(0x[0-9a-fA-F]{40})$/;
const EVM_NATIVE_ASSET_ID_PATTERN = /^(eip155:[1-9][0-9]*)\/slip44:(0|[1-9][0-9]*)$/;
const SOLANA_ASSET_ID_PATTERN = new RegExp(
    `^${LTP1_SOLANA_ASSET_NAMESPACE}/(?:token:[1-9A-HJ-NP-Za-km-z]{32,44}|slip44:501)$`,
);

/** Canonicalize an asset id and return the context network its chain maps to. */
function normalizeSwapAssetId(assetId: string): { assetId: string; network: string } {
    const erc20 = EVM_ERC20_ASSET_ID_PATTERN.exec(assetId);
    if (erc20) return { assetId: `${erc20[1]}/erc20:${erc20[2].toLowerCase()}`, network: erc20[1] };
    const native = EVM_NATIVE_ASSET_ID_PATTERN.exec(assetId);
    if (native) return { assetId, network: native[1] };
    if (SOLANA_ASSET_ID_PATTERN.test(assetId)) return { assetId, network: LTP1_SOLANA_NETWORK };
    return fail(`unsupported swap asset id "${assetId}"`);
}

/** Spec §4.3: symbols drop every `$` before the §4.2 normalization. */
function swapSymbolLabel(symbol: string): string {
    return symbol.normalize('NFKC').replaceAll('$', '');
}

function buildSwapAsset(input: Ltp1SwapAssetInput, field: string) {
    const { assetId, network } = normalizeSwapAssetId(input.assetId);
    if (!Number.isInteger(input.decimals) || input.decimals < 0 || input.decimals > 255) {
        fail(`${field}.decimals must be an integer 0–255`);
    }
    if (!UNSIGNED_INTEGER_STRING_PATTERN.test(input.rawQuantity))
        fail(`${field}.rawQuantity must be an integer string`);
    assertDecimalString(input.displayQuantity, `${field}.displayQuantity`);
    return {
        network,
        asset: {
            assetId,
            name: assertNonEmpty(input.name, `${field}.name`),
            symbol: assertNonEmpty(input.symbol, `${field}.symbol`),
            decimals: input.decimals,
            quantity: { raw: input.rawQuantity, decimals: input.decimals, display: input.displayQuantity },
        },
    };
}

async function swapAssetTags(role: 'fromAsset' | 'toAsset', asset: { assetId: string; name: string; symbol: string }) {
    return [
        await ltp1DigestTag(`ltp1/${role}/`, 'asset', asset.assetId),
        ltp1LabelTag(`ltp1/${role}/name/`, asset.name),
        ltp1LabelTag(`ltp1/${role}/symbol/`, swapSymbolLabel(asset.symbol)),
    ];
}

/**
 * Swap / bridge post: transaction digest, directional asset digests and the four
 * directional name/symbol labels, plus one network tag per chain the assets touch.
 */
export async function buildLtp1TokenSwapPayload(input: Ltp1TokenSwapInput): Promise<OrbCommentMetadataPayload> {
    if (!Number.isSafeInteger(input.chainId) || input.chainId <= 0) fail('chainId must be a positive integer');
    const network = `eip155:${input.chainId}`;
    const txHash = normalizeTxHash(input.txHash, 'txHash');
    const from = buildSwapAsset(input.fromAsset, 'fromAsset');
    const to = buildSwapAsset(input.toAsset, 'toAsset');
    if (input.usdValue !== undefined && !USD_VALUE_PATTERN.test(input.usdValue)) {
        fail('usdValue must be a non-negative decimal string');
    }
    if (input.timestamp !== undefined) assertUnixSeconds(input.timestamp, 'timestamp');
    const executionPlatform = input.executionPlatform
        ? {
              chain: String(input.chainId),
              address: normalizeEvmAddress(input.executionPlatform.address, 'executionPlatform.address'),
          }
        : undefined;
    const identities = input.creatorIdentities ? buildCreatorIdentities(input.creatorIdentities) : undefined;

    const id = `${network}/tx:${txHash}`;
    const categories = [`defi/${input.category}`];
    return {
        lpt1Tags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            ...ltp1CategoryTags(categories),
            ...new Set([network, from.network, to.network].map(ltp1NetworkTag)),
            ...(input.platform ? [ltp1PlatformTag(input.platform)] : []),
            ...(await swapAssetTags('fromAsset', from.asset)),
            ...(await swapAssetTags('toAsset', to.asset)),
            await ltp1DigestTag('ltp1/transaction/', 'transaction', id),
            LTP1_TYPE_TOKEN_SWAP_TAG,
        ]),
        lpt1Attributes: [
            ltp1ContextAttribute({
                version: '1.0',
                contexts: [
                    {
                        type: 'token-swap',
                        id,
                        ...(input.platform ? { platform: input.platform } : {}),
                        categories,
                        network,
                        data: {
                            fromAsset: from.asset,
                            toAsset: to.asset,
                            side: input.side,
                            txType: input.txType,
                            txHash,
                            ...(input.usdValue !== undefined ? { usd_value: input.usdValue } : {}),
                            ...(input.timestamp !== undefined ? { timestamp: input.timestamp } : {}),
                            ...(executionPlatform ? { platform: executionPlatform } : {}),
                        },
                        ...(identities ? { creatorIdentities: identities } : {}),
                    },
                ],
            }),
        ],
    };
}
