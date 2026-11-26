import { buildOrbComposePayload, isValidDirectItemKey, type Lpt1PositionInput } from '#/helpers/lpt1.js';
import type { Ltp1ResolvedTokenAsset } from '#/helpers/ltp1/assets.js';
import type { TakeMetadataPayload } from '#/helpers/ltp1/producers/common.js';
import { ltp1PerpsEnvelope, perpsMarketTags } from '#/helpers/ltp1/producers/perps.js';
import {
    buildLtp1PolymarketMarketPayload,
    type Ltp1PolymarketEventInput,
} from '#/helpers/ltp1/producers/polymarket.js';
import { buildLtp1TokenTags, ltp1TokenEnvelope } from '#/helpers/ltp1/producers/token.js';
import { LTP1_MAX_TAGS, ltp1AssetDigestTag, ltp1ContextAttribute } from '#/helpers/ltp1/protocol.js';
import {
    fireflyPositionAttribute,
    type Ltp1PerpsPosition,
    type Ltp1TokenPosition,
} from '#/helpers/takes/fireflyPosition.js';

/**
 * The compose payloads the Take openers publish: an LTP-1 market/asset post from
 * `helpers/ltp1/producers/` plus Firefly's side channels — the `firefly.position`
 * snapshot, and on prediction events the legacy `lpt1` dual-write for iOS/Orb.
 */

/**
 * Perps comment payload: the market tag set + the market envelope (+ position
 * snapshot). The page passes the entity digest tag it already computed for its query.
 */
export function buildLtp1PerpsTakePayload({
    coin,
    assetIndex,
    position,
    entityTag,
}: {
    coin: string;
    assetIndex: number;
    position?: Ltp1PerpsPosition | null;
    /** Pre-computed `ltp1/entity/…` tag (`ltp1PerpsEntityTag`). */
    entityTag: string;
}): TakeMetadataPayload {
    return {
        takeTags: perpsMarketTags(entityTag, coin),
        takeAttributes: [
            ltp1ContextAttribute(ltp1PerpsEnvelope({ coin, assetIndex })),
            ...(position ? [fireflyPositionAttribute(position)] : []),
        ],
    };
}

/**
 * Token comment payload: the derived tag set + the asset envelope (+ position
 * snapshot). Pass the page's pre-computed `digestTag` to skip re-hashing.
 */
export function buildLtp1TokenTakePayload({
    asset,
    position,
    digestTag,
}: {
    asset: Ltp1ResolvedTokenAsset;
    position?: Ltp1TokenPosition | null;
    /** Pre-computed `ltp1/asset/…` tag; computed from `asset.assetId` when omitted. */
    digestTag?: string;
}): TakeMetadataPayload {
    const resolvedDigestTag = digestTag ?? ltp1AssetDigestTag(asset.assetId);
    return {
        takeTags: buildLtp1TokenTags(asset, resolvedDigestTag),
        takeAttributes: [
            ltp1ContextAttribute(ltp1TokenEnvelope(asset)),
            ...(position ? [fireflyPositionAttribute(position)] : []),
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
export function buildPolymarketEventTakePayload({
    eventSlug,
    event,
    position,
}: {
    eventSlug: string;
    event?: Ltp1PolymarketEventInput | null;
    position?: Lpt1PositionInput | null;
}): TakeMetadataPayload {
    if (!event) return buildOrbComposePayload({ eventSlug, position });

    const ltp1 = buildLtp1PolymarketMarketPayload(event);
    if (!isValidDirectItemKey(eventSlug)) return ltp1;

    const legacyCandidates = position ? [position, null] : [null];
    for (const candidate of legacyCandidates) {
        const legacy = buildOrbComposePayload({ eventSlug, position: candidate });
        const takeTags = [...ltp1.takeTags, ...legacy.takeTags];
        if (takeTags.length > LTP1_MAX_TAGS) continue;
        return {
            takeTags,
            takeAttributes: [...(ltp1.takeAttributes ?? []), ...(legacy.takeAttributes ?? [])],
        };
    }

    return ltp1;
}
