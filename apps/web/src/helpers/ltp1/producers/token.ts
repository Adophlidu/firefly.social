import type { Ltp1ResolvedTokenAsset } from '#/helpers/ltp1/assets.js';
import type { Ltp1CreatorIdentities } from '#/helpers/ltp1/contexts.js';
import {
    assertDecimalString,
    assertNonEmpty,
    assertUnixSeconds,
    buildCreatorIdentities,
    fail,
    ltp1CategoryTags,
    ltp1DigestTag,
    ltp1PlatformTag,
    normalizeEvmAddress,
    normalizeTxHash,
    type TakeMetadataPayload,
    UNSIGNED_INTEGER_STRING_PATTERN,
} from '#/helpers/ltp1/producers/common.js';
import {
    assembleLtp1Tags,
    LTP1_ROOT_TAG,
    LTP1_SOLANA_ASSET_NAMESPACE,
    LTP1_SOLANA_NETWORK,
    ltp1ContextAttribute,
    ltp1LabelTag,
    ltp1NameTag,
    ltp1NetworkTag,
    ltp1TickerTag,
} from '#/helpers/ltp1/protocol.js';

/**
 * LTP-1 producers for `onchain-asset` (token page posts, FW-8341) and
 * `token-swap` (spec §4.3, §4.5, §8.9.4, §8.9.15–§8.9.19).
 */

const LTP1_TYPE_ONCHAIN_ASSET_TAG = 'ltp1/type/onchain-asset';
const LTP1_TYPE_ONCHAIN_ASSET_TOKEN_TAG = 'ltp1/type/onchain-asset/token';
const LTP1_CATEGORY_ASSET_TAG = 'ltp1/category/asset';
const LTP1_TYPE_TOKEN_SWAP_TAG = 'ltp1/type/token-swap';
const USD_VALUE_PATTERN = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/;

// ---- onchain-asset -----------------------------------------------------------------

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

interface Ltp1TokenEnvelope {
    version: '1.0';
    contexts: [Ltp1OnchainAssetContext];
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

// ---- token-swap --------------------------------------------------------------------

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

function swapAssetTags(role: 'fromAsset' | 'toAsset', asset: { assetId: string; name: string; symbol: string }) {
    return [
        ltp1DigestTag(`ltp1/${role}/`, 'asset', asset.assetId),
        ltp1LabelTag(`ltp1/${role}/name/`, asset.name),
        ltp1LabelTag(`ltp1/${role}/symbol/`, swapSymbolLabel(asset.symbol)),
    ];
}

/**
 * Swap / bridge post: transaction digest, directional asset digests and the four
 * directional name/symbol labels, plus one network tag per chain the assets touch.
 */
export function buildLtp1TokenSwapPayload(input: Ltp1TokenSwapInput): TakeMetadataPayload {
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
        takeTags: assembleLtp1Tags([
            LTP1_ROOT_TAG,
            ...ltp1CategoryTags(categories),
            ...new Set([network, from.network, to.network].map(ltp1NetworkTag)),
            ...(input.platform ? [ltp1PlatformTag(input.platform)] : []),
            ...swapAssetTags('fromAsset', from.asset),
            ...swapAssetTags('toAsset', to.asset),
            ltp1DigestTag('ltp1/transaction/', 'transaction', id),
            LTP1_TYPE_TOKEN_SWAP_TAG,
        ]),
        takeAttributes: [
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
