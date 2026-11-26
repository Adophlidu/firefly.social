import { MetadataAttributeType } from '@dimensiondev/enums';
import { EthChainResolver } from '@dimensiondev/web3/resolvers/eth';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';

import { encodeBase32Unpadded } from '#/helpers/lpt1.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

/**
 * Lens Tag Protocol 1.0 (LTP-1, spec v1.0 2026-11-06) shared primitives plus the
 * perps and token producers (FW-8341). The other context types live in
 * `ltp1Producers.ts`, the reader in `ltp1Contexts.ts`, query filters in `ltp1Queries.ts`.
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
 * - Position data NEVER goes into tags or the envelope: it rides a separate
 *   `firefly.position` JSON attribute (a Firefly side channel) that only web
 *   renders as the position pill.
 *
 * Spec + reference implementation: DimensionDev/Lens_Tag_Protocol
 * (`LENS_CONTEXT_PROTOCOL.md`, `scripts/ltp1-*.mjs`).
 */

// ---- Protocol constants ------------------------------------------------------------

/** Root marker every LTP-1 post carries. */
export const LTP1_ROOT_TAG = 'ltp1';
/** Metadata attribute key holding the stringified `{version, contexts}` envelope. */
export const LTP1_CONTEXT_ATTRIBUTE_KEY = 'ltp1.context';
/**
 * Firefly side-channel attribute holding the author's position snapshot.
 * Not part of the LTP-1 spec; deliberately outside `ltp1.context` because the
 * spec forbids position data inside contexts (validator: "Unsupported position data").
 */
export const FIREFLY_POSITION_ATTRIBUTE_KEY = 'firefly.position';

/** Perps market tags (Hyperliquid is currently the only perps platform). */
const LTP1_TYPE_HYPERLIQUID_PERP_MARKET_TAG = 'ltp1/type/hyperliquid-perp-market';

/**
 * Perps posts carry BOTH network spellings: the spec (§3) and the Android app
 * write `hyperliquid`, while web's earlier comments wrote `hyperliquid-mainnet`.
 */
export const LTP1_NETWORK_HYPERLIQUID_TAGS = ['ltp1/network/hyperliquid', 'ltp1/network/hyperliquid-mainnet'] as const;
export const LTP1_PLATFORM_HYPERLIQUID_TAG = 'ltp1/platform/hyperliquid';
export const LTP1_CATEGORY_DERIVATIVES_TAG = 'ltp1/category/derivatives';
export const LTP1_CATEGORY_PERPETUALS_TAG = 'ltp1/category/derivatives/perpetuals';

/** Onchain-asset (token page) tags. */
const LTP1_TYPE_ONCHAIN_ASSET_TAG = 'ltp1/type/onchain-asset';
const LTP1_TYPE_ONCHAIN_ASSET_TOKEN_TAG = 'ltp1/type/onchain-asset/token';
const LTP1_CATEGORY_ASSET_TAG = 'ltp1/category/asset';

/** CAIP-2 network ids of the chains the spec's native registry covers. */
const LTP1_ETHEREUM_NETWORK = 'eip155:1';

export const LTP1_BITCOIN_NETWORK = 'bip122:000000000019d6689c085ae165831e93';
/** Solana mainnet namespace inside asset ids (`solana:5eyk…/token:<mint>`). */
export const LTP1_SOLANA_ASSET_NAMESPACE = 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp';
/** Solana's context `network` marker (spec §4.1): the bare chain name, not the CAIP-2 id. */
export const LTP1_SOLANA_NETWORK = 'solana';

const LTP1_ETHEREUM_CHAIN_ID = 1;

/** CoinGecko chain id of Solana mainnet (the only non-EVM contract chain web resolves). */
const LTP1_SOLANA_CHAIN_ID = 101;

/** Max unique tags on one Lens post (spec limit). */
export const LTP1_MAX_TAGS = 20;
/** Max UTF-8 bytes of a complete tag (spec limit). */
export const LTP1_MAX_TAG_BYTES = 50;

/** Position badges treat a USD value below this as dust: hidden snapshots, `<$0.01` text, dropped positions. */
export const LTP1_TOKEN_DUST_MIN_VISIBLE_USD = 0.01;

/** Token position visibility gate shared by the badge and the compose snapshot. */
export function isTokenPositionVisible(usdValue: number): boolean {
    return Number.isFinite(usdValue) && usdValue >= LTP1_TOKEN_DUST_MIN_VISIBLE_USD;
}

// ---- Envelope ----------------------------------------------------------------------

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

/** Onchain-asset (token) context — the single context of a token comment. */
interface Ltp1OnchainAssetContext {
    type: 'onchain-asset';
    /** CAIP-19-style asset id, e.g. `eip155:1/erc20:0x…` or `eip155:1/slip44:60`. */
    id: string;
    categories: [`asset/${'native' | 'fungible-token'}`];
    network: string;
    data: {
        asset: {
            kind: 'native' | 'fungible-token';
            standard: 'slip44' | 'erc20' | 'spl-token';
            assetId: string;
            name: string;
            symbol?: string;
            decimals: number;
        };
    };
}

interface Ltp1PerpsEnvelope {
    version: '1.0';
    contexts: [Ltp1PerpsMarketContext, Ltp1PerpsMarketCompanion];
}

interface Ltp1TokenEnvelope {
    version: '1.0';
    contexts: [Ltp1OnchainAssetContext];
}

/** Any `{version, contexts}` envelope a producer stringifies into `ltp1.context`. */
export interface Ltp1Envelope {
    version: '1.0';
    contexts: readonly object[];
}

// ---- Position side channel (firefly.position) --------------------------------------

/** Perps position snapshot attached to a comment the author holds a market in. */
export interface Ltp1PerpsPosition {
    schema: 1;
    kind: 'perps';
    /** Raw Hyperliquid coin name, e.g. "BTC" (what the entity tag scopes by). */
    coin: string;
    leverage: number;
    side: 'long' | 'short';
    /** Position notional at comment time (USD). */
    usdValue: number;
}

/** Token holding snapshot attached to a comment the author holds the token in. */
export interface Ltp1TokenPosition {
    schema: 1;
    kind: 'token';
    /** Token symbol for the amount pill; the LTP-1 tags carry no symbol. */
    symbol: string;
    /** Wallet balance in token units at comment time. */
    amount: number;
    /** Balance × token price at comment time (USD). */
    usdValue: number;
}

export type Ltp1FireflyPosition = Ltp1PerpsPosition | Ltp1TokenPosition;

/** The `ltp1.context` attribute — ONE JSON attribute per post (spec layout). */
export function ltp1ContextAttribute(envelope: Ltp1Envelope): MetadataAttribute {
    return { key: LTP1_CONTEXT_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON, value: JSON.stringify(envelope) };
}

/** The `firefly.position` side-channel attribute (see header). */
export function fireflyPositionAttribute(position: Ltp1FireflyPosition): MetadataAttribute {
    return { key: FIREFLY_POSITION_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON, value: JSON.stringify(position) };
}

export function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

function validateFireflyPosition(value: unknown): Ltp1FireflyPosition | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (record.schema !== 1) return null;
    if (record.kind === 'perps') {
        if (typeof record.coin !== 'string' || !record.coin) return null;
        if (record.side !== 'long' && record.side !== 'short') return null;
        if (!isFiniteNumber(record.leverage) || !isFiniteNumber(record.usdValue)) return null;
        return {
            schema: 1,
            kind: 'perps',
            coin: record.coin,
            leverage: record.leverage,
            side: record.side,
            usdValue: record.usdValue,
        };
    }
    if (record.kind === 'token') {
        if (typeof record.symbol !== 'string' || !record.symbol) return null;
        if (!isFiniteNumber(record.amount) || !isFiniteNumber(record.usdValue)) return null;
        return { schema: 1, kind: 'token', symbol: record.symbol, amount: record.amount, usdValue: record.usdValue };
    }
    return null;
}

/**
 * Read the position back from a post's `attributes[]`. Matches by key ONLY —
 * the Lens GraphQL API returns metadata attributes without their `type` — and
 * validates the payload shape, returning null on anything malformed.
 */
export function readFireflyPosition(attributes?: MetadataAttribute[] | null): Ltp1FireflyPosition | null {
    const raw = attributes?.find((attribute) => attribute.key === FIREFLY_POSITION_ATTRIBUTE_KEY)?.value;
    if (typeof raw !== 'string' || !raw) return null;

    try {
        return validateFireflyPosition(JSON.parse(raw));
    } catch {
        return null; // malformed JSON — render no badge, never throw on a foreign post
    }
}

// ---- Digest + name/ticker labels ---------------------------------------------------

const textEncoder = new TextEncoder();

function utf8Bytes(text: string): number {
    return textEncoder.encode(text).length;
}

/** Bytes of the SHA-256 prefix a digest uses: 160 bits → exactly 32 unpadded Base32 chars. */
const LTP1_DIGEST_BYTES = 20;

/** The digest namespaces of spec §4.1, §4.6 and §5.2 (the hash input is `ltp1:<kind>:<id>`). */
export type Ltp1DigestKind = 'asset' | 'collection' | 'entity' | 'trade' | 'transaction';

/** Raw digest body: SHA-256(`"ltp1:<kind>:<id>"`), first 20 bytes, lowercase unpadded Base32. */
export async function ltp1Digest(kind: Ltp1DigestKind, id: string): Promise<string> {
    const digest = new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`ltp1:${kind}:${id}`)),
    );
    return encodeBase32Unpadded(digest.subarray(0, LTP1_DIGEST_BYTES));
}

/**
 * Deterministic asset tag: `SHA-256("ltp1:asset:" + assetId)`, first 20 bytes,
 * lowercase unpadded Base32 → `ltp1/asset/<32 chars>` (spec §asset identity).
 * Async (Web Crypto `crypto.subtle.digest`); callers cache per assetId.
 */
export async function ltp1AssetDigestTag(assetId: string): Promise<string> {
    return `ltp1/asset/${await ltp1Digest('asset', assetId)}`;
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

// ---- Perps family ------------------------------------------------------------------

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
 * post, slug `38chr90hd3fj33p42ds`). Async (Web Crypto); callers cache per assetIndex.
 */
export async function ltp1PerpsEntityTag(assetIndex: number): Promise<string> {
    return `ltp1/entity/${await ltp1Digest('entity', ltp1PerpsMarketId(assetIndex))}`;
}

/** Characters a coin may contain for its raw entity tag to be usable in a Lens tag filter. */
const LTP1_QUERYABLE_COIN_PATTERN = /^[A-Za-z0-9]+$/;

/**
 * The RAW perps entity tag `ltp1/entity/<coin>` (spec §3/§5.2 and the Android
 * app, e.g. `ltp1/entity/BTC`), or null when the coin cannot be queried: the
 * Lens API feeds tag filters to PostgreSQL `to_tsquery`, and a `:` (HIP-3 names
 * such as `xyz:XYZ100`) or other tsquery operators make it reject the whole
 * filter (verified live: `PgError db error: syntax error in tsquery`).
 */
export function ltp1PerpsRawEntityTag(coin: string): string | null {
    if (!LTP1_QUERYABLE_COIN_PATTERN.test(coin)) return null;
    const tag = `ltp1/entity/${coin}`;
    return utf8Bytes(tag) <= LTP1_MAX_TAG_BYTES ? tag : null;
}

/**
 * Both entity tags of a perps market: the digest always, the raw coin tag when
 * it is queryable — so web reads Android's posts and Android reads web's.
 */
export function ltp1PerpsEntityTags(entityDigestTag: string, coin: string): string[] {
    const raw = ltp1PerpsRawEntityTag(coin);
    return raw ? [entityDigestTag, raw] : [entityDigestTag];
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
                asset: assetIndex,
                market: { name: coin },
            },
            { asset: assetIndex, market: { name: coin } },
        ],
    };
}

function perpsMarketTags(entityDigestTag: string, coin: string): string[] {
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
export async function buildLtp1PerpsTags(assetIndex: number, coin: string): Promise<string[]> {
    return perpsMarketTags(await ltp1PerpsEntityTag(assetIndex), coin);
}

// ---- Token family ------------------------------------------------------------------

/** A token page's asset, resolved to the exact LTP-1 identity the spec can encode. */
export interface Ltp1ResolvedTokenAsset {
    /** CAIP-19-style asset id, e.g. `eip155:1/erc20:0x…` or `eip155:1/slip44:60`. */
    assetId: string;
    /** Context network: CAIP-2 for EVM/Bitcoin, the bare `solana` marker for Solana. */
    network: string;
    kind: 'native' | 'fungible-token';
    standard: 'slip44' | 'erc20' | 'spl-token';
    name: string;
    symbol?: string;
    decimals: number;
}

type Ltp1TokenSource = Pick<CoinGeckoToken, 'id' | 'name' | 'symbol' | 'chainId' | 'address' | 'platform_info'>;

/** The spec's native-asset registry: the only slip44 natives LTP-1 v1.0 encodes. */
const LTP1_NATIVE_REGISTRY: Readonly<Record<string, Ltp1ResolvedTokenAsset>> = {
    // CoinGecko coin ids of the three natives.
    ethereum: {
        assetId: `${LTP1_ETHEREUM_NETWORK}/slip44:60`,
        network: LTP1_ETHEREUM_NETWORK,
        kind: 'native',
        standard: 'slip44',
        name: 'Ether',
        symbol: 'ETH',
        decimals: 18,
    },
    bitcoin: {
        assetId: `${LTP1_BITCOIN_NETWORK}/slip44:0`,
        network: LTP1_BITCOIN_NETWORK,
        kind: 'native',
        standard: 'slip44',
        name: 'Bitcoin',
        symbol: 'BTC',
        decimals: 8,
    },
    solana: {
        assetId: `${LTP1_SOLANA_ASSET_NAMESPACE}/slip44:501`,
        network: LTP1_SOLANA_NETWORK,
        kind: 'native',
        standard: 'slip44',
        name: 'Solana',
        symbol: 'SOL',
        decimals: 9,
    },
};

/** The CoinGecko coin id of a native (`slip44`) asset id in the registry, e.g. `ethereum`; null otherwise. */
export function resolveLtp1NativeCoinGeckoId(assetId: string): string | null {
    const entry = Object.entries(LTP1_NATIVE_REGISTRY).find(([, asset]) => asset.assetId === assetId);
    return entry?.[0] ?? null;
}

/**
 * The native coin of an EVM chain web knows (viem chain metadata) as
 * `eip155:<chain>/slip44:60`, or null for chains it does not know. Coin type 60
 * on every chain (BNB and POL included) is outside the spec registry, but it is
 * what the Android app writes on swap Takes and token pages, so web uses the
 * same id to keep both apps' Takes on one token page.
 */
export function resolveLtp1EvmNativeAsset(chainId: number): Ltp1ResolvedTokenAsset | null {
    if (!Number.isSafeInteger(chainId) || chainId <= 0) return null;
    let native: { name: string; symbol: string; decimals: number };
    try {
        native = EthChainResolver.nativeCurrency(chainId);
    } catch {
        return null;
    }

    return {
        assetId: `eip155:${chainId}/slip44:60`,
        network: `eip155:${chainId}`,
        kind: 'native',
        standard: 'slip44',
        name: native.name,
        symbol: native.symbol,
        decimals: native.decimals,
    };
}

/** The chain of an EVM native asset id (`eip155:<chain>/slip44:60`); null for anything else. */
export function resolveLtp1EvmNativeChainId(assetId: string): number | null {
    const match = /^eip155:([1-9][0-9]*)\/slip44:60$/.exec(assetId);
    return match ? Number(match[1]) : null;
}

type Ltp1PlatformEntry = NonNullable<Ltp1TokenSource['platform_info']>[number];

/**
 * A chain's native coin as this token, or null. The coin's symbol must match
 * the chain's native symbol so a platform entry without an address on a chain
 * where the coin is not the gas token never becomes that chain's native asset.
 */
function resolveNativeEntry(token: Ltp1TokenSource, chainId: number, decimals: number): Ltp1ResolvedTokenAsset | null {
    if (chainId === LTP1_SOLANA_CHAIN_ID) return token.id === 'solana' ? LTP1_NATIVE_REGISTRY.solana : null;
    const native = resolveLtp1EvmNativeAsset(chainId);
    if (!native || native.symbol?.toLowerCase() !== token.symbol?.toLowerCase()) return null;
    return decimals === native.decimals ? native : null;
}

/**
 * One `platform_info` entry as an LTP-1 asset. Natives (empty or placeholder
 * address) are checked BEFORE contracts, so the ETH `0xeee…` placeholder can
 * never parse as an ERC-20 contract. Contracts need integer decimals (they
 * decide the asset id); EVM contracts lowercase into `eip155:<chain>/erc20:…`,
 * Solana mints keep their Base58 casing; anything else is null.
 */
function resolvePlatformEntry(token: Ltp1TokenSource & { name: string }, entry: Ltp1PlatformEntry) {
    const address = entry.token_address.trim();
    if (!Number.isInteger(entry.decimals) || entry.decimals < 0) return null;
    if (isNativeTokenAddress(address)) return resolveNativeEntry(token, entry.chain_id, entry.decimals);

    if (entry.chain_id === LTP1_SOLANA_CHAIN_ID) {
        if (!isValidAddressSolana(address)) return null;
        return {
            assetId: `${LTP1_SOLANA_ASSET_NAMESPACE}/token:${address}`,
            network: LTP1_SOLANA_NETWORK,
            kind: 'fungible-token',
            standard: 'spl-token',
            name: token.name,
            symbol: token.symbol,
            decimals: entry.decimals,
        } satisfies Ltp1ResolvedTokenAsset;
    }
    if (isValidAddressEthereum(address)) {
        return {
            assetId: `eip155:${entry.chain_id}/erc20:${address.toLowerCase()}`,
            network: `eip155:${entry.chain_id}`,
            kind: 'fungible-token',
            standard: 'erc20',
            name: token.name,
            symbol: token.symbol,
            decimals: entry.decimals,
        } satisfies Ltp1ResolvedTokenAsset;
    }
    return null;
}

function isSamePlatformAddress(a: string, b: string): boolean {
    return isNativeTokenAddress(a) ? isNativeTokenAddress(b) : a.toLowerCase() === b.toLowerCase();
}

/** The assets a token page shows Takes about, and the one a Take published from it is about. */
export interface Ltp1TokenPageAssets {
    /** The asset a Take published from the page is about. */
    asset: Ltp1ResolvedTokenAsset;
    /** Every asset whose Takes the page lists, `asset` first; only `asset` when a chain is selected. */
    assets: Ltp1ResolvedTokenAsset[];
}

/**
 * Resolve a token page's `{token, chainId?, address?}` onto LTP-1 asset
 * identities, or null when nothing can be encoded (⇒ the surface hides the
 * Takes tab: cex coins, unknown chains, contracts without decimals).
 *
 * - With the `?chainId=&address=` switcher params, the page is that one
 *   `platform_info` entry.
 * - Without them, the page lists every resolvable entry and publishes about one.
 *   A coin that is a chain's native coin publishes as that native coin (the
 *   default chain's, else Ethereum's, else the first: BNB on BSC, ETH on
 *   mainnet); any other coin as its Ethereum mainnet entry, else the default
 *   chain's entry, else the first resolvable one.
 * - A coin without `platform_info` falls back to the spec's native registry
 *   (Bitcoin, Solana, Ether on mainnet).
 */
export function resolveLtp1TokenPageAssets({
    token,
    chainId,
    address,
}: {
    token?: Ltp1TokenSource | null;
    chainId?: number;
    address?: string;
}): Ltp1TokenPageAssets | null {
    if (!token?.id || !token.name) return null;
    const source = { ...token, name: token.name };
    const entries = token.platform_info ?? [];

    if (!entries.length) {
        const native = LTP1_NATIVE_REGISTRY[token.id];
        return native ? { asset: native, assets: [native] } : null;
    }

    if (chainId !== undefined || address !== undefined) {
        const selectedChainId = chainId ?? token.chainId;
        const selectedAddress = address ?? token.address ?? '';
        const entry = entries.find(
            (item) =>
                item.chain_id === selectedChainId && isSamePlatformAddress(item.token_address.trim(), selectedAddress),
        );
        const asset = entry ? resolvePlatformEntry(source, entry) : null;
        return asset ? { asset, assets: [asset] } : null;
    }

    const resolved = entries.flatMap((entry) => {
        const asset = resolvePlatformEntry(source, entry);
        return asset ? [{ entry, asset }] : [];
    });
    if (!resolved.length) return null;

    const defaultAddress = token.address ?? '';
    const isDefaultEntry = ({ entry }: (typeof resolved)[number]) =>
        entry.chain_id === token.chainId && isSamePlatformAddress(entry.token_address.trim(), defaultAddress);
    // The token of a coin-id page often carries no chain of its own, so a coin that is a
    // chain's gas token is recognised from its entries, not from the default chain.
    const natives = resolved.filter(({ asset }) => asset.kind === 'native');
    const primary =
        natives.find(isDefaultEntry) ??
        natives.find(({ entry }) => entry.chain_id === LTP1_ETHEREUM_CHAIN_ID) ??
        natives[0] ??
        resolved.find(({ entry }) => entry.chain_id === LTP1_ETHEREUM_CHAIN_ID) ??
        resolved.find(isDefaultEntry) ??
        resolved[0];

    const assets = [primary.asset];
    for (const { asset } of resolved) {
        if (!assets.some((item) => item.assetId === asset.assetId)) assets.push(asset);
    }

    return { asset: primary.asset, assets };
}

/** The asset a Take published from the token page is about (see `resolveLtp1TokenPageAssets`). */
export function resolveLtp1TokenAsset(options: {
    token?: Ltp1TokenSource | null;
    chainId?: number;
    address?: string;
}): Ltp1ResolvedTokenAsset | null {
    return resolveLtp1TokenPageAssets(options)?.asset ?? null;
}

/** Context network → `ltp1/network/…` tag (spec §4.1: EVM chain id, `bitcoin-mainnet`, `solana`). */
export function ltp1NetworkTag(network: string): string {
    if (/^eip155:[1-9][0-9]*$/.test(network)) return `ltp1/network/${network.slice('eip155:'.length)}`;
    if (network === LTP1_BITCOIN_NETWORK) return 'ltp1/network/bitcoin-mainnet';
    if (network === LTP1_SOLANA_NETWORK) return 'ltp1/network/solana';
    throw new Error(`LTP-1 unsupported asset network: ${network}`);
}

/** Token envelope: the single onchain-asset context (no snapshot needed). */
export function ltp1TokenEnvelope(asset: Ltp1ResolvedTokenAsset): Ltp1TokenEnvelope {
    return {
        version: '1.0',
        contexts: [
            {
                type: 'onchain-asset',
                id: asset.assetId,
                categories: [`asset/${asset.kind}`],
                network: asset.network,
                data: {
                    asset: {
                        kind: asset.kind,
                        standard: asset.standard,
                        assetId: asset.assetId,
                        name: asset.name,
                        ...(asset.symbol ? { symbol: asset.symbol } : {}),
                        decimals: asset.decimals,
                    },
                },
            },
        ],
    };
}

/**
 * The full derived token tag set — for a pure asset post this MUST be exactly
 * the published set (the spec's asset-association validator rejects anything
 * extra or missing).
 */
export function buildLtp1TokenTags(asset: Ltp1ResolvedTokenAsset, digestTag: string): string[] {
    return assembleLtp1Tags([
        LTP1_ROOT_TAG,
        LTP1_TYPE_ONCHAIN_ASSET_TAG,
        LTP1_TYPE_ONCHAIN_ASSET_TOKEN_TAG,
        ltp1NetworkTag(asset.network),
        LTP1_CATEGORY_ASSET_TAG,
        `ltp1/category/asset/${asset.kind}`,
        digestTag,
        ltp1NameTag(asset.name),
        ...(asset.symbol ? [ltp1TickerTag(asset.symbol)] : []),
    ]);
}

// ---- Compose payloads --------------------------------------------------------------

/**
 * `{ lpt1Tags, lpt1Attributes }` every LTP-1 comment surface opens the compose
 * modal with (the store's carrier names are the generic ones — see
 * `ComposeModalOpenProps`). Replies omit them entirely: they carry only the
 * position attribute, so they never match any surface's tag query.
 */
export interface OrbCommentMetadataPayload {
    lpt1Tags: string[];
    lpt1Attributes?: MetadataAttribute[];
}

/**
 * Perps comment payload: the market tag set + the market envelope (+ position
 * snapshot). The entity digest is Web Crypto–async, so it comes in
 * pre-computed (the page caches it per assetIndex) — with it supplied, this
 * builder is synchronous.
 */
export function buildLtp1PerpsCommentPayload({
    coin,
    assetIndex,
    position,
    entityTag,
}: {
    coin: string;
    assetIndex: number;
    position?: Ltp1PerpsPosition | null;
    /** Pre-computed `ltp1/entity/…` tag (`ltp1PerpsEntityTag`), cached per assetIndex. */
    entityTag: string;
}): OrbCommentMetadataPayload {
    return {
        lpt1Tags: perpsMarketTags(entityTag, coin),
        lpt1Attributes: [
            ltp1ContextAttribute(ltp1PerpsEnvelope({ coin, assetIndex })),
            ...(position ? [fireflyPositionAttribute(position)] : []),
        ],
    };
}

/**
 * Token comment payload: the derived tag set + the asset envelope (+ position
 * snapshot). Async because the digest needs Web Crypto — pass a pre-computed
 * `digestTag` (the page caches it per assetId) to keep this instant.
 */
export async function buildLtp1TokenCommentPayload({
    asset,
    position,
    digestTag,
}: {
    asset: Ltp1ResolvedTokenAsset;
    position?: Ltp1TokenPosition | null;
    /** Pre-computed `ltp1/asset/…` tag; computed from `asset.assetId` when omitted. */
    digestTag?: string;
}): Promise<OrbCommentMetadataPayload> {
    const resolvedDigestTag = digestTag ?? (await ltp1AssetDigestTag(asset.assetId));
    return {
        lpt1Tags: buildLtp1TokenTags(asset, resolvedDigestTag),
        lpt1Attributes: [
            ltp1ContextAttribute(ltp1TokenEnvelope(asset)),
            ...(position ? [fireflyPositionAttribute(position)] : []),
        ],
    };
}
