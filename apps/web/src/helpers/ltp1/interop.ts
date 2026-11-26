import { EthChainResolver } from '@dimensiondev/web3/resolvers/eth';

import type { Ltp1ResolvedTokenAsset } from '#/helpers/ltp1/assets.js';
import { LTP1_MAX_TAG_BYTES, utf8Bytes } from '#/helpers/ltp1/protocol.js';

/**
 * Android-interop shims (ADR 0012 §4): where the spec and the Android app
 * disagree, web reads both forms and writes a superset. The shims that are a
 * constant or a small function live here; the ones that are a branch inside a
 * builder or reader stay in place, marked `// Android interop:`.
 */

/**
 * Perps posts carry BOTH network spellings: the spec (§3) and the Android app
 * write `hyperliquid`, while web's earlier comments wrote `hyperliquid-mainnet`.
 */
export const LTP1_NETWORK_HYPERLIQUID_TAGS = ['ltp1/network/hyperliquid', 'ltp1/network/hyperliquid-mainnet'] as const;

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

/** Android's label slug: lowercase, every run of non `[a-z0-9]` characters becomes one `-`. */
export function androidLabelSlug(label: string): string {
    return label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
