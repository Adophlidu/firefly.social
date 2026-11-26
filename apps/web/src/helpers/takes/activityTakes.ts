import { PolymarketBetType, PredictionPlatform } from '@dimensiondev/enums';
import { isNativeTokenAddress, isZeroAddressEthereum } from '@dimensiondev/web3/utils/isZeroAddress';
import { BigNumber } from 'bignumber.js';

import { isCrossChainSwap } from '#/helpers/isCrossChainSwap.js';
import type { Ltp1CreatorIdentities, Ltp1IdentityPlatform, Ltp1PerpTradeAction } from '#/helpers/ltp1/contexts.js';
import { resolveLtp1EvmNativeAsset } from '#/helpers/ltp1/interop.js';
import type { Ltp1PerpTradeInput } from '#/helpers/ltp1/producers/perps.js';
import {
    isLtp1PolymarketEventId,
    type Ltp1PolymarketEventInput,
    type Ltp1PolymarketTradeInput,
} from '#/helpers/ltp1/producers/polymarket.js';
import type { Ltp1SwapAssetInput, Ltp1TokenSwapInput } from '#/helpers/ltp1/producers/token.js';
import { getSafeSwapDisplayLabel } from '#/helpers/resolveSwapActivityPresentation.js';
import { resolveSwapActivityStatus } from '#/helpers/resolveSwapActivityStatus.js';
import type {
    BetsActivity,
    FireflyDisplayInfo,
    PerpsActivity,
    SwapActivity,
    SwapToken,
} from '#/providers/types/Firefly.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

/**
 * Adapters from the trade feed items (Predictions / Perps / Swaps) to the LTP-1
 * producer inputs, so a trade cell can open a Take about that exact trade.
 * Each returns null when the item cannot produce a context the protocol's
 * readers accept; the cell then hides its Take button.
 */

const EVM_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;
const ZERO_TX_HASH_PATTERN = /^0x0{64}$/;
const DECIMAL_STRING_PATTERN = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;
const UNSIGNED_INTEGER_STRING_PATTERN = /^(0|[1-9][0-9]*)$/;
const POSITIVE_INTEGER_STRING_PATTERN = /^[1-9][0-9]*$/;
const FIREFLY_UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ENS_NAME_PATTERN = /^[^\s/]+\.eth$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** `displayInfo.type` as the feed backend sends it (wider than `WatchType`). */
const IDENTITY_PLATFORM_BY_DISPLAY_TYPE: Readonly<Record<string, Ltp1IdentityPlatform>> = {
    firefly: 'firefly',
    lens: 'lens',
    farcaster: 'farcaster',
    bsky: 'bluesky',
    bluesky: 'bluesky',
    ens: 'ens',
    twitter: 'x',
    x: 'x',
};

function isEvmAddress(value: string | null | undefined): value is string {
    return !!value && EVM_ADDRESS_PATTERN.test(value);
}

function isNonzeroTxHash(value: string | null | undefined): value is string {
    return !!value && TX_HASH_PATTERN.test(value) && !ZERO_TX_HASH_PATTERN.test(value);
}

function nonEmpty(value: string | null | undefined): string | undefined {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
}

/** A plain decimal string (no exponent, no grouping), or null when the value is not a finite number. */
function toDecimalString(value: string | number | null | undefined): string | null {
    if (value === null || value === undefined || value === '') return null;
    const text = String(value);
    if (DECIMAL_STRING_PATTERN.test(text)) return text;
    const number = new BigNumber(text);
    return number.isFinite() ? number.toFixed() : null;
}

/**
 * The one associated account the feed backend resolved for the trader's wallet
 * (`displayInfo`), mapped onto a spec §4.4 identity. The backend has already
 * picked a single account, so this cannot re-apply the spec priority; it only
 * drops what the spec would reject (a Firefly id that is not a UUID v4, a
 * non-numeric fid or X user id) rather than invent another account.
 */
export function resolveLtp1CreatorIdentity(
    displayInfo: FireflyDisplayInfo | null | undefined,
): Ltp1CreatorIdentities['identities'] {
    if (!displayInfo) return undefined;
    const type: string = displayInfo.type ?? '';
    const handle = nonEmpty(displayInfo.handle);

    // A wallet entry's handle is its primary ENS name when it has one.
    if (type === 'wallet') {
        return handle && ENS_NAME_PATTERN.test(handle) ? { platform: 'ens', id: handle } : undefined;
    }

    const platform = IDENTITY_PLATFORM_BY_DISPLAY_TYPE[type];
    const id = nonEmpty(displayInfo.socialId) ?? nonEmpty(displayInfo.id);
    if (!platform || !id) return undefined;
    if (platform === 'firefly' && !FIREFLY_UUID_V4_PATTERN.test(id)) return undefined;
    if ((platform === 'farcaster' || platform === 'x') && !POSITIVE_INTEGER_STRING_PATTERN.test(id)) return undefined;

    const name = nonEmpty(displayInfo.name);
    // The backend falls back to the id (or the wallet) when an account has no handle / name.
    const isOwnValue = (value: string | undefined) =>
        !!value && value !== id && value.toLowerCase() !== displayInfo.walletAddress?.toLowerCase();
    return {
        platform,
        id,
        ...(isOwnValue(name) ? { name } : {}),
        ...(isOwnValue(handle) ? { handle } : {}),
    };
}

function buildCreatorIdentities(
    senderWallet: string,
    ownerWallet: string | undefined,
    displayInfo: FireflyDisplayInfo | null | undefined,
): Ltp1CreatorIdentities {
    const identities = resolveLtp1CreatorIdentity(displayInfo);
    return {
        wallet: { senderWallet, ...(ownerWallet ? { ownerWallet } : {}) },
        ...(identities ? { identities } : {}),
    };
}

// ---- Prediction activity → polymarket-trade ----------------------------------------

/**
 * The event slug of a Polymarket activity that can become a `polymarket-trade`
 * Take once its event resolves, or null. The feed item does not carry the
 * numeric event id the context needs; the cell resolves the event by this slug
 * (`topicId`) at click time.
 */
export function resolvePredictionTakeEventSlug(activity: BetsActivity): string | null {
    if (activity.platform !== PredictionPlatform.Polymarket) return null;
    if (!isNonzeroTxHash(activity.transactionHash) || !isEvmAddress(activity.proxyWallet)) return null;
    if (!nonEmpty(activity.conditionId) || !nonEmpty(activity.asset)) return null;
    if (activity.side !== PolymarketBetType.Buy && activity.side !== PolymarketBetType.Sell) return null;
    if (!Number.isSafeInteger(activity.outcomeIndex) || activity.outcomeIndex < 0) return null;
    if (!Number.isSafeInteger(activity.timestamp) || activity.timestamp <= 0) return null;
    if (!Number.isFinite(Number(activity.price)) || !Number.isFinite(Number(activity.size))) return null;
    return nonEmpty(activity.topicId) ?? null;
}

/** The resolved event as the context's `data.market` (spec §5.2: `id` is the EVENT id). */
function toLtp1PolymarketEventInput(
    event: BetsEventDataForUI,
    fallbackSlug: string,
    conditionId?: string,
): Ltp1PolymarketEventInput | null {
    if (event.platform !== PredictionPlatform.Polymarket || !isLtp1PolymarketEventId(event.id)) return null;
    const market =
        event.markets.find((item) => !!conditionId && item.conditionId.toLowerCase() === conditionId.toLowerCase()) ??
        event.markets[0];
    return {
        eventId: event.id,
        slug: event.slug ?? fallbackSlug,
        title: event.title,
        icon: event.icon ?? event.image ?? '',
        version: market?.version ?? 'v1',
        gameId: event.sportData?.gameId ? String(event.sportData.gameId) : '',
    };
}

export function toLtp1PolymarketTradeInput(
    activity: BetsActivity,
    event: BetsEventDataForUI,
): Ltp1PolymarketTradeInput | null {
    const slug = resolvePredictionTakeEventSlug(activity);
    if (!slug) return null;
    const eventInput = toLtp1PolymarketEventInput(event, slug, activity.conditionId);
    if (!eventInput) return null;

    const proxyWallet = activity.proxyWallet.toLowerCase();
    const owner = [activity.owner, activity.wallet].find(isEvmAddress)?.toLowerCase();
    return {
        event: eventInput,
        trade: {
            conditionId: activity.conditionId,
            icon: activity.icon ?? '',
            outcome: activity.outcome ?? '',
            outcomeIndex: activity.outcomeIndex,
            price: Number(activity.price),
            proxyWallet,
            side: activity.side,
            size: Number(activity.size),
            // Already Unix seconds: the feed's `timestamp` is the block time in seconds.
            timestamp: activity.timestamp,
            title: activity.title ?? '',
            tokenId: activity.asset,
            transactionHash: activity.transactionHash,
        },
        // Spec §4.4: the proxy wallet sends Polymarket trades; the EOA that owns it is the owner.
        creatorIdentities: buildCreatorIdentities(
            proxyWallet,
            owner && owner !== proxyWallet ? owner : undefined,
            activity.displayInfo,
        ),
    };
}

// ---- Perps activity → hyperliquid-perp-trade ---------------------------------------

/** The perps feed's `action` labels as the LTP-1 context's (Android's) values. */
const PERP_ACTIVITY_ACTIONS: Readonly<Record<string, Ltp1PerpTradeAction>> = {
    Open: 'open',
    Close: 'close',
    Increased: 'increased',
    Reduced: 'reduced',
    Flip: 'reversed',
};

export function toLtp1PerpTradeInput(activity: PerpsActivity): Ltp1PerpTradeInput | null {
    // `tx_key` is `tid:<tid>` when Hyperliquid reports an all-zero hash; those rows have no trade id.
    if (!isNonzeroTxHash(activity.hash)) return null;
    const user = [activity.owner, activity.wallet].find(isEvmAddress)?.toLowerCase();
    if (!user || !nonEmpty(activity.coin)) return null;
    if (!activity.asset || !UNSIGNED_INTEGER_STRING_PATTERN.test(activity.asset)) return null;
    const assetIndex = Number(activity.asset);
    if (!Number.isSafeInteger(assetIndex)) return null;

    // The row aggregates every fill of the backend transaction; the context names its first fill and order.
    const tid = activity.tids?.find((value) => UNSIGNED_INTEGER_STRING_PATTERN.test(value));
    const oid = activity.oids?.find((value) => UNSIGNED_INTEGER_STRING_PATTERN.test(value));
    const feeToken = nonEmpty(activity.fee_token);
    if (!tid || !oid || !feeToken) return null;

    // The feed's `side` is the fill's direction, not the position's: a "Close Long" row says `short`
    // (checked against the live feed, where it always matches the sign of `net_sz`), so it maps
    // straight to Hyperliquid's fill side, `B` buy / `A` sell.
    const side = activity.side === 'long' ? 'B' : activity.side === 'short' ? 'A' : null;
    const action = PERP_ACTIVITY_ACTIONS[activity.action];
    const px = toDecimalString(activity.avg_px);
    const sz = toDecimalString(activity.total_sz);
    const fee = toDecimalString(activity.fee);
    const closedPnl = toDecimalString(activity.closed_pnl);
    if (!side || !nonEmpty(activity.dir) || !px || !sz || !fee || !closedPnl) return null;
    // `event_at` is already Unix seconds.
    if (!Number.isSafeInteger(activity.event_at) || activity.event_at <= 0) return null;

    // Android decodes leverage as an Int and drops the whole Take on a fraction, so only whole leverage is kept.
    const leverage = Number(activity.leverage_setting);
    return {
        coin: activity.coin,
        assetIndex,
        user,
        tid,
        oid,
        side,
        dir: activity.dir,
        px,
        sz,
        time: activity.event_at,
        fee,
        feeToken,
        closedPnl,
        ...(Number.isSafeInteger(leverage) && leverage > 0 ? { leverage } : {}),
        ...(action ? { action } : {}),
        txHash: activity.hash,
        // Spec §4.4: the Hyperliquid sender is `data.user`.
        creatorIdentities: buildCreatorIdentities(user, undefined, activity.displayInfo),
    };
}

// ---- Swap activity → token-swap ----------------------------------------------------

/**
 * A swap token as an LTP-1 asset: ERC-20 contracts by chain + lowercased
 * address, and a chain's native coin (any native placeholder address) as
 * the id token pages use (`resolveLtp1EvmNativeAsset`). Natives of chains web
 * does not know (non-EVM legs included) resolve to null.
 */
function resolveSwapAsset(
    token: SwapToken,
    chainId: number,
): { assetId: string; name?: string; symbol?: string; decimals?: number } | null {
    if (!Number.isSafeInteger(chainId) || chainId <= 0) return null;
    const address = token.address?.trim() ?? '';
    if (isNativeTokenAddress(address)) return resolveLtp1EvmNativeAsset(chainId);
    return isEvmAddress(address) ? { assetId: `eip155:${chainId}/erc20:${address.toLowerCase()}` } : null;
}

function toSwapAssetInput(token: SwapToken | null | undefined, chainId: number): Ltp1SwapAssetInput | null {
    if (!token) return null;
    const asset = resolveSwapAsset(token, chainId);
    if (!asset) return null;
    const symbol = asset.symbol ?? getSafeSwapDisplayLabel(token.symbol);
    const name = asset.name ?? getSafeSwapDisplayLabel(token.name) ?? symbol;
    const decimals = token.decimal;
    if (!symbol || !name) return null;
    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 255) return null;
    // `amount_str` is counted in the feed token's decimals; a native whose chain says otherwise is unreadable.
    if (asset.decimals !== undefined && asset.decimals !== decimals) return null;
    // `amount_str` is the raw integer amount; the display amount is derived from it so both always agree.
    const rawQuantity = token.amount_str?.trim() ?? '';
    if (!UNSIGNED_INTEGER_STRING_PATTERN.test(rawQuantity)) return null;
    return {
        assetId: asset.assetId,
        name,
        symbol,
        decimals,
        rawQuantity,
        displayQuantity: new BigNumber(rawQuantity).shiftedBy(-decimals).toFixed(),
    };
}

/** `Uniswap V3` → `uniswap-v3`; omitted when the DEX name has no slug-safe characters. */
export function toLtp1PlatformSlug(dexName: string | null | undefined): string | undefined {
    const label = getSafeSwapDisplayLabel(dexName);
    if (!label) return undefined;
    const slug = label
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return SLUG_PATTERN.test(slug) ? slug : undefined;
}

function positiveUsdValue(value: string | null | undefined): string | undefined {
    const number = value ? new BigNumber(value) : null;
    return number?.isFinite() && number.isGreaterThan(0) ? number.toFixed() : undefined;
}

/**
 * The trade's USD value as the cell's sentence states it: the traded token's
 * fill price × amount, else the backend's USD amount for that token. Omitted
 * (not zero) when unknown, per spec §4.5.
 */
function resolveSwapUsdValue(activity: SwapActivity): string | undefined {
    const token = activity.type === 'sell' ? activity.from_token : (activity.target_token ?? activity.to_token);
    if (!token) return undefined;
    const price = positiveUsdValue(token.history_price);
    const amount = token.amount_num ? new BigNumber(token.amount_num) : null;
    if (price && amount?.isFinite()) return positiveUsdValue(amount.multipliedBy(price).toFixed());
    return positiveUsdValue(token.amount_usd);
}

export function toLtp1TokenSwapInput(activity: SwapActivity): Ltp1TokenSwapInput | null {
    // Intents carry an order id rather than the executed transaction; failed swaps have nothing to discuss.
    if (activity.is_intent || typeof activity.intent_status === 'number') return null;
    if (resolveSwapActivityStatus(activity) !== 'success') return null;
    if (!isNonzeroTxHash(activity.hash) || !isEvmAddress(activity.owner)) return null;

    const isBridge = isCrossChainSwap(activity);
    const fromAsset = toSwapAssetInput(activity.from_token, activity.chain_id);
    const toAsset = toSwapAssetInput(activity.to_token, activity.to_chain_id ?? activity.chain_id);
    if (!fromAsset || !toAsset) return null;

    const timestamp = Number(activity.timestamp);
    const platform = toLtp1PlatformSlug(activity.dex_name);
    const usdValue = resolveSwapUsdValue(activity);
    const routerAddress = activity.router_address?.trim();
    return {
        chainId: activity.chain_id,
        txHash: activity.hash,
        category: isBridge ? 'bridge' : 'swap',
        ...(platform ? { platform } : {}),
        fromAsset,
        toAsset,
        side: activity.type === 'buy' || activity.type === 'sell' ? activity.type : 'swap',
        txType: isBridge ? 'bridge' : 'swap',
        ...(usdValue ? { usdValue } : {}),
        // The feed's `timestamp` is Unix seconds as a string.
        ...(Number.isSafeInteger(timestamp) && timestamp > 0 ? { timestamp } : {}),
        ...(isEvmAddress(routerAddress) && !isZeroAddressEthereum(routerAddress)
            ? { executionPlatform: { address: routerAddress } }
            : {}),
        creatorIdentities: buildCreatorIdentities(activity.owner.toLowerCase(), undefined, activity.displayInfo),
    };
}
