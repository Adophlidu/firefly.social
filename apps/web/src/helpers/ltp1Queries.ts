import { isValidDirectItemKey, lpt1EventQueryTags, lpt1ItemTag } from '#/helpers/lpt1.js';
import { ltp1LabelTag, ltp1PerpsEntityTags } from '#/helpers/ltp1.js';

/**
 * Lens tag filters for every LTP-1 surface. The Lens API accepts exactly one
 * mode per filter (`all` or `oneOf`, never both — verified live: "Cannot specify
 * more than one of one_of, all, or one_of_prefix"), each with 1–10 values (spec §2).
 */
export type Ltp1TagsFilter = { all: string[] } | { oneOf: string[] };

/** The six context type tags: a post carrying any of them is a Take (Home / Profile filter). */
const LTP1_TAKE_TYPE_TAGS = [
    'ltp1/type/polymarket-market',
    'ltp1/type/polymarket-trade',
    'ltp1/type/token-swap',
    'ltp1/type/hyperliquid-perp-market',
    'ltp1/type/hyperliquid-perp-trade',
    'ltp1/type/onchain-asset',
] as const;

export const LTP1_TAKES_FILTER: Ltp1TagsFilter = { oneOf: [...LTP1_TAKE_TYPE_TAGS] };

/**
 * A Polymarket event's feed: the LTP-1 event entity tag (market and trade Takes,
 * from web and Android) OR the legacy `lpt1/item/<slug>` tag of comments
 * published before LTP-1. The slug item tag alone identifies the event — legacy
 * replies omit it, so they still nest under their parent. Without an entity tag
 * (no canonical event id) only the legacy `all` query is possible.
 */
export function ltp1PolymarketEventQueryFilter(entityTag: string | null, eventSlug: string): Ltp1TagsFilter {
    if (!entityTag) return { all: lpt1EventQueryTags(eventSlug) };
    // A slug too long for an `lpt1` item key has no legacy posts to find (nobody can publish that tag).
    if (!isValidDirectItemKey(eventSlug)) return { oneOf: [entityTag] };
    return { oneOf: [entityTag, lpt1ItemTag(eventSlug)] };
}

/** A perps market's feed: web's entity digest OR the raw coin tag Android writes (when queryable). */
export function ltp1PerpsQueryFilter(entityDigestTag: string, coin: string): Ltp1TagsFilter {
    return { oneOf: ltp1PerpsEntityTags(entityDigestTag, coin) };
}

/** The three tags of one asset digest: asset commentary and swaps on either side. */
export function ltp1TokenDigestTags(assetDigestTag: string): string[] {
    const prefix = 'ltp1/asset/';
    if (!assetDigestTag.startsWith(prefix)) throw new Error(`Not an LTP-1 asset tag: "${assetDigestTag}"`);
    const digest = assetDigestTag.slice(prefix.length);
    return [assetDigestTag, `ltp1/fromAsset/${digest}`, `ltp1/toAsset/${digest}`];
}

/**
 * A token's feed: asset commentary (`ltp1/asset/<d>`) and swaps on either side
 * (`ltp1/fromAsset/<d>`, `ltp1/toAsset/<d>`). The three tags share one digest
 * (`ltp1:asset:<assetId>`), so this takes the `ltp1/asset/…` tag the page caches.
 */
export function ltp1TokenQueryFilter(assetDigestTag: string): Ltp1TagsFilter {
    return { oneOf: ltp1TokenDigestTags(assetDigestTag) };
}

/** Lens joins `oneOf` values into one tsquery, so one value with an operator fails the whole query (verified live). */
const TSQUERY_OPERATOR_PATTERN = /[&|!():*<>'\\\s]/u;

/** Android's label slug: lowercase, every run of non `[a-z0-9]` characters becomes one `-`. */
function androidLabelSlug(label: string): string {
    return label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/**
 * A multi-chain coin's feed: every Take labelled with its symbol (`ltp1/ticker/…`
 * on asset Takes, `ltp1/{from,to}Asset/symbol/…` on swaps, in web's and
 * Android's slug spellings) plus the publishing asset's digest tags. A symbol
 * is not an identity, so the page keeps only Takes whose context names one of
 * its assets (`isTakeAboutTokenAssets`).
 */
export function ltp1TokenSymbolQueryFilter(symbol: string, assetDigestTag: string): Ltp1TagsFilter {
    // Spec §4.3: swap symbol labels drop every `$`.
    const swapSymbol = symbol.replaceAll('$', '');
    const labels = [
        ['ltp1/ticker/', symbol],
        ['ltp1/ticker/', androidLabelSlug(symbol)],
        ...(['fromAsset', 'toAsset'] as const).flatMap((role) => [
            [`ltp1/${role}/symbol/`, swapSymbol],
            [`ltp1/${role}/symbol/`, androidLabelSlug(symbol)],
        ]),
    ].flatMap(([prefix, label]) => {
        try {
            const tag = ltp1LabelTag(prefix, label);
            return TSQUERY_OPERATOR_PATTERN.test(tag) ? [] : [tag];
        } catch {
            return []; // the label slugs to nothing
        }
    });
    return { oneOf: [...new Set([...labels, ...ltp1TokenDigestTags(assetDigestTag)])] };
}
