import type { Ltp1CreatorIdentities, Ltp1PerpTradeAction } from '#/helpers/ltp1/contexts.js';
import { LTP1_NETWORK_HYPERLIQUID_TAGS, ltp1PerpsEntityTags } from '#/helpers/ltp1/interop.js';
import {
    assertDecimalString,
    assertNonEmpty,
    assertUnixSeconds,
    buildCreatorIdentities,
    fail,
    ltp1DigestTag,
    normalizeEvmAddress,
    normalizeTxHash,
    type TakeMetadataPayload,
    UNSIGNED_INTEGER_STRING_PATTERN,
} from '#/helpers/ltp1/producers/common.js';
import {
    assembleLtp1Tags,
    isFiniteNumber,
    LTP1_ROOT_TAG,
    ltp1ContextAttribute,
    ltp1Digest,
} from '#/helpers/ltp1/protocol.js';

/**
 * LTP-1 producers for `hyperliquid-perp-market` (FW-8341, spec §8.9.5) and
 * `hyperliquid-perp-trade` (spec §4.6–§4.8, §8.9.8). Hyperliquid is currently
 * the only perps platform.
 */

const LTP1_TYPE_HYPERLIQUID_PERP_MARKET_TAG = 'ltp1/type/hyperliquid-perp-market';
const LTP1_TYPE_HYPERLIQUID_PERP_TRADE_TAG = 'ltp1/type/hyperliquid-perp-trade';
const LTP1_PLATFORM_HYPERLIQUID_TAG = 'ltp1/platform/hyperliquid';
const LTP1_CATEGORY_DERIVATIVES_TAG = 'ltp1/category/derivatives';
const LTP1_CATEGORY_PERPETUALS_TAG = 'ltp1/category/derivatives/perpetuals';

// ---- hyperliquid-perp-market -------------------------------------------------------

/**
 * Hyperliquid perp-market context — always the FIRST of two adjacent contexts.
 * `asset` + `market` repeat the companion's values because the Android reader
 * only looks at the typed object; the spec's validator accepts the extra fields.
 */
interface Ltp1PerpsMarketContext {
    type: 'hyperliquid-perp-market';
    id: string;
    platform: 'hyperliquid';
    categories: ['derivatives/perpetuals'];
    asset: number;
    market: { name: string };
}

/**
 * The perps market companion object — deliberately UNTYPED (no `type`/`id`):
 * the spec's §8.9.5 layout keeps the asset index and coin name in a second
 * object right after the market context.
 */
interface Ltp1PerpsMarketCompanion {
    asset: number;
    market: { name: string };
}

interface Ltp1PerpsEnvelope {
    version: '1.0';
    contexts: [Ltp1PerpsMarketContext, Ltp1PerpsMarketCompanion];
}

/**
 * Canonical Hyperliquid mainnet perp-market id — the entity digest input and the envelope context id.
 * `assetIndex` is Hyperliquid's global perp asset index (`hlCoinIndex`), NOT the per-dex universe
 * index: HIP-3 dexes restart their universe at 0, so a local index would collide with main-dex
 * markets (e.g. `xyz` dex index 0 vs BTC). On the main dex both are equal.
 */
export function ltp1PerpsMarketId(assetIndex: number): string {
    return `hyperliquid:mainnet:perp:${assetIndex}`;
}

/**
 * The perps entity DIGEST tag: `ltp1/entity/<digest>` where digest =
 * SHA-256(`"ltp1:entity:<marketId>"`), first 20 bytes, lowercase Base32 —
 * what web has written since FW-8341 (read back from the protocol's own §8.9.5
 * post, slug `38chr90hd3fj33p42ds`).
 */
export function ltp1PerpsEntityTag(assetIndex: number): string {
    return `ltp1/entity/${ltp1Digest('entity', ltp1PerpsMarketId(assetIndex))}`;
}

/**
 * Perps envelope: the spec's §8.9.5 market context + untyped companion, with
 * `asset`/`market` also on the typed object for the Android reader.
 */
export function ltp1PerpsEnvelope({ coin, assetIndex }: { coin: string; assetIndex: number }): Ltp1PerpsEnvelope {
    return {
        version: '1.0',
        contexts: [
            {
                type: 'hyperliquid-perp-market',
                id: ltp1PerpsMarketId(assetIndex),
                platform: 'hyperliquid',
                categories: ['derivatives/perpetuals'],
                // Android interop (ADR 0012 §4): Android reads `asset`/`market` only from the typed object.
                asset: assetIndex,
                market: { name: coin },
            },
            { asset: assetIndex, market: { name: coin } },
        ],
    };
}

/** The perps market tag set from a pre-computed entity digest tag (both entity and network spellings). */
export function perpsMarketTags(entityDigestTag: string, coin: string): string[] {
    return assembleLtp1Tags([
        LTP1_ROOT_TAG,
        LTP1_CATEGORY_DERIVATIVES_TAG,
        LTP1_CATEGORY_PERPETUALS_TAG,
        ...ltp1PerpsEntityTags(entityDigestTag, coin),
        ...LTP1_NETWORK_HYPERLIQUID_TAGS,
        LTP1_PLATFORM_HYPERLIQUID_TAG,
        LTP1_TYPE_HYPERLIQUID_PERP_MARKET_TAG,
    ]);
}

/** The full perps market tag set (both entity spellings, both network spellings). */
export function buildLtp1PerpsTags(assetIndex: number, coin: string): string[] {
    return perpsMarketTags(ltp1PerpsEntityTag(assetIndex), coin);
}

// ---- hyperliquid-perp-trade --------------------------------------------------------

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
export function buildLtp1PerpTradePayload(input: Ltp1PerpTradeInput): TakeMetadataPayload {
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
    const entityDigestTag = ltp1PerpsEntityTag(input.assetIndex);
    return {
        takeTags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            LTP1_CATEGORY_DERIVATIVES_TAG,
            LTP1_CATEGORY_PERPETUALS_TAG,
            ...ltp1PerpsEntityTags(entityDigestTag, input.coin),
            ...LTP1_NETWORK_HYPERLIQUID_TAGS,
            LTP1_PLATFORM_HYPERLIQUID_TAG,
            ltp1DigestTag('ltp1/trade/', 'trade', id),
            LTP1_TYPE_HYPERLIQUID_PERP_TRADE_TAG,
        ]),
        takeAttributes: [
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
                            // Android interop (ADR 0012 §4): the spec allows fractional leverage, but
                            // Android decodes it into an Int and would drop the whole Take; Hyperliquid
                            // leverage is integral anyway.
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
