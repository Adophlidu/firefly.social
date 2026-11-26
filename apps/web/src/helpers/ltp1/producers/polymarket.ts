import type { Ltp1CreatorIdentities, Ltp1PolymarketMarketInfo, Ltp1PolymarketTrade } from '#/helpers/ltp1/contexts.js';
import {
    assertUnixSeconds,
    buildCreatorIdentities,
    fail,
    ltp1CategoryTags,
    ltp1DigestTag,
    normalizeEvmAddress,
    normalizeTxHash,
    type TakeMetadataPayload,
} from '#/helpers/ltp1/producers/common.js';
import { assembleLtp1Tags, isFiniteNumber, LTP1_ROOT_TAG, ltp1ContextAttribute } from '#/helpers/ltp1/protocol.js';

/** LTP-1 producers for `polymarket-market` and `polymarket-trade` (spec §5.1–§5.3, §8.9.1–§8.9.2). */

const POLYMARKET_EVENT_ID_PATTERN = /^[1-9][0-9]*$/;
/** Polygon PoS: the chain every Polymarket trade settles on. */
const POLYMARKET_CHAIN_ID = 137;

const LTP1_TYPE_POLYMARKET_MARKET_TAG = 'ltp1/type/polymarket-market';
const LTP1_TYPE_POLYMARKET_TRADE_TAG = 'ltp1/type/polymarket-trade';
const LTP1_PLATFORM_POLYMARKET_TAG = 'ltp1/platform/polymarket';

/** Spec §5.2: the Polymarket event id is a canonical positive decimal string (never via Number). */
export function isLtp1PolymarketEventId(eventId: string): boolean {
    return POLYMARKET_EVENT_ID_PATTERN.test(eventId);
}

/** `ltp1/entity/<digest of polymarket:event:<eventId>>` (spec §5.3 vector: 31552 → `gbqlsexq…`). */
export function ltp1PolymarketEventEntityTag(eventId: string): string {
    if (!isLtp1PolymarketEventId(eventId)) fail(`Polymarket event id must be a canonical decimal string: "${eventId}"`);
    return ltp1DigestTag('ltp1/entity/', 'entity', `polymarket:event:${eventId}`);
}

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
export function buildLtp1PolymarketMarketPayload(event: Ltp1PolymarketEventInput): TakeMetadataPayload {
    const market = polymarketMarketInfo(event);
    const categories = event.categories ?? ['prediction-market'];
    return {
        takeTags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            ...ltp1CategoryTags(categories),
            ltp1PolymarketEventEntityTag(market.id),
            LTP1_PLATFORM_POLYMARKET_TAG,
            LTP1_TYPE_POLYMARKET_MARKET_TAG,
        ]),
        takeAttributes: [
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
export function buildLtp1PolymarketTradePayload({
    event,
    trade,
    creatorIdentities,
}: Ltp1PolymarketTradeInput): TakeMetadataPayload {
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
        takeTags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            ...ltp1CategoryTags(categories),
            ltp1PolymarketEventEntityTag(market.id),
            `ltp1/network/${POLYMARKET_CHAIN_ID}`,
            LTP1_PLATFORM_POLYMARKET_TAG,
            ltp1DigestTag('ltp1/trade/', 'trade', id),
            ltp1DigestTag('ltp1/transaction/', 'transaction', `eip155:${POLYMARKET_CHAIN_ID}/tx:${transactionHash}`),
            LTP1_TYPE_POLYMARKET_TRADE_TAG,
        ]),
        takeAttributes: [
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
