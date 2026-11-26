import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';

import { resolveLtp1EvmNativeAsset } from '#/helpers/ltp1/interop.js';
import { LTP1_BITCOIN_NETWORK, LTP1_SOLANA_ASSET_NAMESPACE, LTP1_SOLANA_NETWORK } from '#/helpers/ltp1/protocol.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

/**
 * LTP-1 token asset identity: CAIP-19-style asset ids, the spec's native
 * registry, and the mapping from a token page (CoinGecko coin + `platform_info`)
 * onto the asset ids a Take about it names.
 */

/** CAIP-2 network ids of the chains the spec's native registry covers. */
const LTP1_ETHEREUM_NETWORK = 'eip155:1';

const LTP1_ETHEREUM_CHAIN_ID = 1;

/** CoinGecko chain id of Solana mainnet (the only non-EVM contract chain web resolves). */
const LTP1_SOLANA_CHAIN_ID = 101;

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

/** `eip155:<chainId>/…` → chain id; null for non-EVM asset ids. */
export function resolveLtp1EvmChainId(assetId: string): number | null {
    const match = /^eip155:([1-9][0-9]*)\//.exec(assetId);
    return match ? Number(match[1]) : null;
}

/** The contract / mint address of an asset id; null for natives (`slip44`). */
export function resolveLtp1AssetAddress(assetId: string): string | null {
    const match = /\/(?:erc20|erc721|erc1155|token):([^/]+)$/.exec(assetId);
    return match?.[1] ?? null;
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
