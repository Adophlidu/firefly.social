import { MetadataAttributeType } from '@dimensiondev/enums';
import { sha256 } from 'viem';

import { encodeBase32Unpadded } from '#/helpers/lpt1.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';

/**
 * Lens Tag Protocol 1.0 (LTP-1, spec v1.0 2026-11-06) shared primitives: root
 * constants, limits, the digest, label tags, tag assembly and the `ltp1.context`
 * envelope attribute. The rest of the protocol layer sits next to this file:
 * `contexts.ts` (reader), `assets.ts` (token asset identity), `producers/`
 * (one builder per context type), `queries.ts` (Lens tag filters) and
 * `interop.ts` (the Android-interop shims of ADR 0012 §4). Nothing in
 * `helpers/ltp1/` knows about Takes; Firefly's Take logic lives in `helpers/takes/`.
 *
 * NOT to be confused with `helpers/lpt1.ts` (one-letter transposition): that is
 * the legacy "Lens Post Tag Protocol" (`lpt1/*`) scheme of the earlier
 * Polymarket event comments, still written alongside LTP-1 for iOS/Orb. LTP-1:
 *
 * - `tags[]` — the sorted derived tag set (queryable); a pure asset post's tags
 *   MUST exactly equal the derived set (`ltp1` + type/network/category/entity or
 *   digest + name/ticker labels).
 * - ONE `ltp1.context` metadata attribute — `{version:"1.0",contexts:[…]}`
 *   stringified into a JSON attribute.
 * - Position data NEVER goes into tags or the envelope (Firefly carries it in a
 *   separate `firefly.position` attribute, `helpers/takes/fireflyPosition.ts`).
 *
 * Spec + reference implementation: DimensionDev/Lens_Tag_Protocol
 * (`LENS_CONTEXT_PROTOCOL.md`, `scripts/ltp1-*.mjs`).
 */

// ---- Protocol constants ------------------------------------------------------------

/** Root marker every LTP-1 post carries. */
export const LTP1_ROOT_TAG = 'ltp1';
/** Metadata attribute key holding the stringified `{version, contexts}` envelope. */
export const LTP1_CONTEXT_ATTRIBUTE_KEY = 'ltp1.context';

export const LTP1_BITCOIN_NETWORK = 'bip122:000000000019d6689c085ae165831e93';
/** Solana mainnet namespace inside asset ids (`solana:5eyk…/token:<mint>`). */
export const LTP1_SOLANA_ASSET_NAMESPACE = 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp';
/** Solana's context `network` marker (spec §4.1): the bare chain name, not the CAIP-2 id. */
export const LTP1_SOLANA_NETWORK = 'solana';

/** Max unique tags on one Lens post (spec limit). */
export const LTP1_MAX_TAGS = 20;
/** Max UTF-8 bytes of a complete tag (spec limit). */
export const LTP1_MAX_TAG_BYTES = 50;

// ---- Value patterns ----------------------------------------------------------------

/** A 0x-prefixed EVM address in any case; readers that need the spec's lowercase form check it on top. */
export const EVM_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
/** A complete 0x-prefixed 32-byte transaction hash. */
export const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;
/** The all-zero hash, which no real transaction has. */
export const ZERO_TX_HASH_PATTERN = /^0x0{64}$/;
/** A plain decimal string: optional sign, no leading zeros, no exponent, no grouping. */
export const DECIMAL_STRING_PATTERN = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;
/** A Firefly account id (UUID v4). */
export const FIREFLY_UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// ---- Envelope ----------------------------------------------------------------------

/** Any `{version, contexts}` envelope a producer stringifies into `ltp1.context`. */
export interface Ltp1Envelope {
    version: '1.0';
    contexts: readonly object[];
}

/** The `ltp1.context` attribute — ONE JSON attribute per post (spec layout). */
export function ltp1ContextAttribute(envelope: Ltp1Envelope): MetadataAttribute {
    return { key: LTP1_CONTEXT_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON, value: JSON.stringify(envelope) };
}

export function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

// ---- Digest + name/ticker labels ---------------------------------------------------

const textEncoder = new TextEncoder();

export function utf8Bytes(text: string): number {
    return textEncoder.encode(text).length;
}

/** Bytes of the SHA-256 prefix a digest uses: 160 bits → exactly 32 unpadded Base32 chars. */
const LTP1_DIGEST_BYTES = 20;

/** The digest namespaces of spec §4.1, §4.6 and §5.2 (the hash input is `ltp1:<kind>:<id>`). */
export type Ltp1DigestKind = 'asset' | 'collection' | 'entity' | 'trade' | 'transaction';

/** Raw digest body: SHA-256(`"ltp1:<kind>:<id>"`), first 20 bytes, lowercase unpadded Base32. */
export function ltp1Digest(kind: Ltp1DigestKind, id: string): string {
    const digest = sha256(textEncoder.encode(`ltp1:${kind}:${id}`), 'bytes');
    return encodeBase32Unpadded(digest.subarray(0, LTP1_DIGEST_BYTES));
}

/**
 * Deterministic asset tag: `SHA-256("ltp1:asset:" + assetId)`, first 20 bytes,
 * lowercase unpadded Base32 → `ltp1/asset/<32 chars>` (spec §asset identity).
 */
export function ltp1AssetDigestTag(assetId: string): string {
    return `ltp1/asset/${ltp1Digest('asset', assetId)}`;
}

/**
 * Label slug: NFKC → trim → collapse whitespace → locale-independent lowercase
 * → spaces to `-`. Byte budgets are applied by the tag builders, not here.
 */
export function ltp1SlugLabel(text: string): string {
    return text.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase().replaceAll(' ', '-');
}

/**
 * `<prefix><slug>` with the slugged label truncated on UTF-8 character
 * boundaries to the 50-byte tag ceiling. Throws when the label truncates to an
 * empty string (a producer MUST NOT publish a bare prefix tag).
 */
export function ltp1LabelTag(prefix: string, label: string): string {
    const budget = LTP1_MAX_TAG_BYTES - utf8Bytes(prefix);
    let output = '';
    let bytes = 0;
    // Iterate code points (not chars) so a surrogate pair never splits mid-emoji.
    for (const character of ltp1SlugLabel(label)) {
        const size = utf8Bytes(character);
        if (bytes + size > budget) break;
        output += character;
        bytes += size;
    }

    if (!output) throw new Error(`LTP-1 label "${label}" truncates to an empty ${prefix} tag`);
    return prefix + output;
}

/** `ltp1/name/<slug(name)>` — label budget 40 bytes. */
export function ltp1NameTag(name: string): string {
    return ltp1LabelTag('ltp1/name/', name);
}

/** `ltp1/ticker/<slug(symbol)>` — label budget 38 bytes. */
export function ltp1TickerTag(symbol: string): string {
    return ltp1LabelTag('ltp1/ticker/', symbol);
}

// ---- Tag assembly ------------------------------------------------------------------

/**
 * De-dupe → sort → enforce the spec limits (≤20 unique tags, each 1–50 UTF-8
 * bytes). A producer MUST NOT publish an invalid set — throw beats a post that
 * the protocol's validators reject after it is on-chain.
 */
export function assembleLtp1Tags(tags: string[]): string[] {
    const unique = [...new Set(tags)].sort();
    if (unique.length > LTP1_MAX_TAGS) {
        throw new Error(`LTP-1 tag count ${unique.length} exceeds limit of ${LTP1_MAX_TAGS}`);
    }

    for (const tag of unique) {
        const bytes = utf8Bytes(tag);
        if (bytes === 0 || bytes > LTP1_MAX_TAG_BYTES) {
            throw new Error(`LTP-1 tag "${tag}" is ${bytes} bytes; limit is ${LTP1_MAX_TAG_BYTES}`);
        }
    }

    return unique;
}

/** Context network → `ltp1/network/…` tag (spec §4.1: EVM chain id, `bitcoin-mainnet`, `solana`). */
export function ltp1NetworkTag(network: string): string {
    if (/^eip155:[1-9][0-9]*$/.test(network)) return `ltp1/network/${network.slice('eip155:'.length)}`;
    if (network === LTP1_BITCOIN_NETWORK) return 'ltp1/network/bitcoin-mainnet';
    if (network === LTP1_SOLANA_NETWORK) return 'ltp1/network/solana';
    throw new Error(`LTP-1 unsupported asset network: ${network}`);
}
