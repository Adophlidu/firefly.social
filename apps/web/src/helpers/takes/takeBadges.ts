import type { TokenAsset } from '@dimensiondev/types/firefly';
import { SOLANA_BACKEND_CHAIN_ID } from '@dimensiondev/web3/chains/sol';
import { ETH_NATIVE_TOKEN_ADDRESS, SOL_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { formatTokenAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { BigNumber } from 'bignumber.js';

import { type Lpt1PositionOutput, parseLpt1Tags, readLpt1Position, readLpt1PositionFromTags } from '#/helpers/lpt1.js';
import { resolveLtp1AssetAddress, resolveLtp1EvmChainId } from '#/helpers/ltp1/assets.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { LTP1_SOLANA_ASSET_NAMESPACE } from '#/helpers/ltp1/protocol.js';
import {
    isTokenPositionVisible,
    LTP1_TOKEN_DUST_MIN_VISIBLE_USD,
    readFireflyPosition,
} from '#/helpers/takes/fireflyPosition.js';
import type { PolymarketPositionV2Data, WalletProfileInfo } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/**
 * Live author badge of a Take (FW-8380): what the author holds NOW in the
 * Take's market, coin or token, read at view time like the Android app
 * (`LensTagProtocolRepository`). These pure functions pick the author's Firefly
 * wallet, match the live rows to the Take and format the badge text.
 */

/** A market of a Polymarket event, as far as a legacy position snapshot can name it. */
export interface TakeBadgeEventMarket {
    id: string;
    conditionId: string;
    /** 2-way legs merged into a 3-way moneyline; a snapshot may name a leg. */
    originalMoneylineMarkets?: TakeBadgeEventMarket[];
}

/**
 * What a Take's badge is about; null for contexts without a badge (token swaps).
 * The optional fields identify the target for the post's snapshot
 * (`readTakeBadgeSnapshot`) and stay out of the live lookup's query key.
 */
export type TakeBadgeTarget =
    | {
          family: 'polymarket';
          eventId: string;
          /** The event's markets once loaded; a legacy snapshot must name one of them. */
          markets?: readonly TakeBadgeEventMarket[];
      }
    | { family: 'perps'; coin: string }
    /** `address` is null for the chain's native coin; `chainId` is the swap backend's (Solana = 501). */
    | {
          family: 'token';
          chainId: number;
          address: string | null;
          /** The asset's symbol, the only identity a `firefly.position` token snapshot carries. */
          symbol?: string;
      };

export function resolveTakeBadgeTarget(context: Ltp1Context): TakeBadgeTarget | null {
    switch (context.type) {
        case 'polymarket-market':
        case 'polymarket-trade':
            return context.market.id ? { family: 'polymarket', eventId: context.market.id } : null;
        case 'hyperliquid-perp-market':
        case 'hyperliquid-perp-trade':
            return context.coin ? { family: 'perps', coin: context.coin } : null;
        case 'onchain-asset': {
            const { assetId } = context.asset;
            const chainId = assetId.startsWith(`${LTP1_SOLANA_ASSET_NAMESPACE}/`)
                ? SOLANA_BACKEND_CHAIN_ID
                : resolveLtp1EvmChainId(assetId);
            if (!chainId) return null;
            const address = resolveLtp1AssetAddress(assetId);
            if (!address && !/\/slip44:\d+$/.test(assetId)) return null;
            const { symbol } = context.asset;
            return symbol ? { family: 'token', chainId, address, symbol } : { family: 'token', chainId, address };
        }
        default:
            return null;
    }
}

/** Stable query-key segment of a target. */
export function takeBadgeTargetKey(target: TakeBadgeTarget): string {
    switch (target.family) {
        case 'polymarket':
            return `polymarket:${target.eventId}`;
        case 'perps':
            return `perps:${target.coin.toLowerCase()}`;
        case 'token':
            return `token:${target.chainId}:${target.address?.toLowerCase() ?? 'native'}`;
    }
}

/** The author's Firefly embedded (Privy) wallets; only these count for a Take badge. */
export interface TakeAuthorWallets {
    /** Lowercase EVM address. */
    evm: string | null;
    solana: string | null;
}

const FIREFLY_WALLET_DATA_SOURCE = 'privy';

function isFireflyWallet(wallet: { address?: string | null; dataSource: string | null }): wallet is {
    address: string;
    dataSource: string;
} {
    return !!wallet.address && wallet.dataSource?.toLowerCase() === FIREFLY_WALLET_DATA_SOURCE;
}

/** First Privy wallet of each kind, or null when the author has neither. */
export function pickTakeAuthorWallets(
    profile: Pick<WalletProfileInfo, 'walletProfiles' | 'solanaWalletProfiles'> | null | undefined,
): TakeAuthorWallets | null {
    if (!profile) return null;
    const evm = profile.walletProfiles?.find(isFireflyWallet)?.address.toLowerCase() ?? null;
    const solana = profile.solanaWalletProfiles?.find(isFireflyWallet)?.address ?? null;
    return evm || solana ? { evm, solana } : null;
}

export interface TakePolymarketPosition {
    conditionId: string;
    outcome: string;
    outcomeIndex: number;
    /** Current market value in USD. */
    currentValue: number;
    /** The market's question, the popover row's fallback title. */
    title: string;
}

/** The author's open positions in the event, largest first; redeemable (resolved) and dust rows dropped. */
export function selectTakePolymarketPositions(
    rows: PolymarketPositionV2Data[],
    eventId: string,
): TakePolymarketPosition[] {
    return (
        rows
            .filter((row) => !row.redeemable && String(row.eventId ?? '') === eventId)
            .map((row) => ({
                conditionId: row.conditionId ?? '',
                outcome: row.outcome ?? '',
                outcomeIndex: row.outcomeIndex ?? 0,
                currentValue: Number(row.currentValue ?? 0),
                title: row.title ?? '',
            }))
            // A position worth nothing (lost side, sold out) would otherwise show `$0` and pass the positions filter.
            .filter(
                (position) =>
                    position.outcome &&
                    Number.isFinite(position.currentValue) &&
                    position.currentValue > LTP1_TOKEN_DUST_MIN_VISIBLE_USD,
            )
            .sort((a, b) => b.currentValue - a.currentValue)
    );
}

/** Slice of a Hyperliquid `clearinghouseState` asset position. */
export interface HyperliquidAssetPosition {
    position: {
        coin: string;
        /** Signed size; negative is short. */
        szi: string;
        positionValue: string;
        leverage?: { value?: number | string };
    };
}

export interface TakePerpsPosition {
    side: 'long' | 'short';
    leverage: number;
    /** Position notional in USD. */
    value: number;
}

/** The dex a coin trades on: `xyz:XYZ100` → `xyz`; the main dex is `''`. */
export function resolveHyperliquidDex(coin: string): string {
    const index = coin.indexOf(':');
    return index > 0 ? coin.slice(0, index) : '';
}

/** The author's open position in `coin` (case-insensitive, `dex:symbol` included); null without side or leverage. */
export function matchTakePerpsPosition(
    assetPositions: HyperliquidAssetPosition[],
    coin: string,
): TakePerpsPosition | null {
    const wanted = coin.trim().toLowerCase();
    for (const { position } of assetPositions) {
        if (position.coin.trim().toLowerCase() !== wanted) continue;
        const size = new BigNumber(position.szi);
        const leverage = Number(position.leverage?.value);
        if (!size.isFinite() || size.isZero() || !Number.isFinite(leverage) || leverage <= 0) continue;
        return {
            side: size.isPositive() ? 'long' : 'short',
            leverage,
            value: Math.abs(Number(position.positionValue) || 0),
        };
    }

    return null;
}

export interface TakeTokenHolding {
    /** Balance in token units. */
    amount: string;
    symbol: string;
    /** Balance × price; null when the backend has no price. */
    usdValue: number | null;
}

function isNativeTokenAddress(address: string) {
    const lower = address.toLowerCase();
    return !lower || lower === ETH_NATIVE_TOKEN_ADDRESS || address === SOL_NATIVE_TOKEN_ADDRESS;
}

/** The wallet's balance of the target token in a `muti-chain` asset list; null when it holds none. */
export function matchTakeTokenHolding(
    assets: TokenAsset[],
    target: Extract<TakeBadgeTarget, { family: 'token' }>,
    walletAddress: string,
): TakeTokenHolding | null {
    const isSolana = target.chainId === SOLANA_BACKEND_CHAIN_ID;
    const sameAddress = (a: string, b: string) => (isSolana ? a === b : a.toLowerCase() === b.toLowerCase());
    const asset = assets.find(
        (item) =>
            Number(item.chainIndex) === target.chainId &&
            sameAddress(item.address, walletAddress) &&
            (target.address ? sameAddress(item.tokenAddress, target.address) : isNativeTokenAddress(item.tokenAddress)),
    );
    if (!asset) return null;
    const balance = new BigNumber(asset.balance);
    if (!balance.isFinite() || balance.lte(0)) return null;
    const price = new BigNumber(asset.tokenPrice);
    return {
        amount: balance.toFixed(),
        symbol: asset.symbol,
        usdValue: price.isFinite() && price.gt(0) ? balance.multipliedBy(price).toNumber() : null,
    };
}

/**
 * Badge dollars, live and snapshot alike: whole dollars from $1, cents below,
 * `<$0.01` for dust.
 */
export function formatTakeBadgeUsd(value: number): string {
    if (!Number.isFinite(value) || value <= 0) return '$0';
    if (value < LTP1_TOKEN_DUST_MIN_VISIBLE_USD) return '<$0.01';
    // en-US on purpose: the badge reads `$5,000` in every locale.
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: value >= 1 ? 0 : 2,
        maximumFractionDigits: value >= 1 ? 0 : 2,
    }).format(value);
}

/** A token holding worth $1+ with a price shows its value; anything else its amount. */
export type TakeTokenBadge = { tone: 'positive'; text: string } | { tone: 'neutral'; text: string };

const TOKEN_VALUE_MIN_USD = 1;

export function resolveTakeTokenBadge(holding: TakeTokenHolding): TakeTokenBadge {
    if (holding.usdValue !== null && holding.usdValue >= TOKEN_VALUE_MIN_USD) {
        return { tone: 'positive', text: formatTakeBadgeUsd(holding.usdValue) };
    }
    const amount = formatTokenAmount(holding.amount, { trimTrailingZeros: true });
    return { tone: 'neutral', text: `${amount} ${holding.symbol.toUpperCase()}` };
}

/** Live lookup result: `null` data means "loaded, holds nothing". */
export type TakeLiveBadgeState<T> =
    | { status: 'pending' }
    | { status: 'no-wallet' }
    | { status: 'error' }
    | { status: 'loaded'; data: T | null };

/** Which badge a cell shows: the live one, the post's snapshot, or nothing. */
export type TakeBadgeSource = 'live' | 'snapshot' | 'none';

/**
 * Live wins once it has loaded; "holds nothing" and "no Firefly wallet" hide
 * the badge even when the post carries a snapshot. The snapshot is written by
 * the author's client, so it only stands in while the lookup is pending or
 * after it failed, never in place of a resolved answer.
 */
export function resolveTakeBadgeSource(live: TakeLiveBadgeState<unknown>, hasSnapshot: boolean): TakeBadgeSource {
    switch (live.status) {
        case 'loaded':
            return live.data ? 'live' : 'none';
        case 'no-wallet':
            return 'none';
        case 'pending':
        case 'error':
            return hasSnapshot ? 'snapshot' : 'none';
    }
}

/**
 * The publish-time position snapshot a post carries for one badge family, in
 * the shape its pill renders. Written by the author's client, so a Take shows it
 * only as the live badge's stand-in (`resolveTakeBadgeSource`).
 */
export type TakeBadgeSnapshot =
    /** Legacy `lpt1` position: the `lpt1_*` attributes, else the position tags. */
    | { family: 'polymarket'; position: Lpt1PositionOutput }
    /** `firefly.position` perps snapshot; `value` is the notional at publish time. */
    | { family: 'perps'; position: TakePerpsPosition }
    /** `firefly.position` token snapshot, above the dust threshold. */
    | { family: 'token'; holding: TakeTokenHolding };

/** Lowercase, trimmed: how Hyperliquid coin names and token symbols compare. */
function normalizeIdentity(value: string): string {
    return value.trim().toLowerCase();
}

/**
 * Whether a perps snapshot's coin is the target's. Case-insensitive like the
 * live match (`matchTakePerpsPosition`). Web writes the base symbol
 * (`mapPerpsPositionToCommentPosition`), so a HIP-3 `xyz:XYZ100` position
 * snapshots as `XYZ100`: a snapshot without a dex prefix matches the target's
 * symbol after its prefix; one with a prefix must match in full.
 */
function isTakeSnapshotPerpsCoin(snapshotCoin: string, targetCoin: string): boolean {
    const snapshot = normalizeIdentity(snapshotCoin);
    const target = normalizeIdentity(targetCoin);
    if (!snapshot) return false;
    if (snapshot === target) return true;
    return !snapshot.includes(':') && target.slice(target.lastIndexOf(':') + 1) === snapshot;
}

/**
 * Whether a legacy Polymarket position is in the target event: its
 * `conditionId`, else its `marketId`, names one of the event's markets (or a
 * leg of a merged moneyline). False while the markets are unknown and for a
 * position that names neither.
 */
function isTakeSnapshotInEvent(
    position: Pick<Lpt1PositionOutput, 'conditionId' | 'marketId'>,
    markets: readonly TakeBadgeEventMarket[] | undefined,
): boolean {
    if (!markets?.length) return false;
    const flat = markets.flatMap((market) => [market, ...(market.originalMoneylineMarkets ?? [])]);
    if (position.conditionId) return flat.some((market) => market.conditionId === position.conditionId);
    if (position.marketId) return flat.some((market) => market.id === position.marketId);
    return false;
}

/**
 * The one reader of a post's position snapshot for a badge target; every
 * visibility rule lives here, so "has a snapshot" and "renders a snapshot"
 * cannot disagree. The snapshot is author-written, so it counts only when it is
 * about the target: the same perps coin (`isTakeSnapshotPerpsCoin`), the
 * target token's symbol (case-insensitive; a target without a symbol cannot be
 * checked and shows none), or a market of the target event
 * (`isTakeSnapshotInEvent`; none while the event's markets are unknown).
 * Null as well when the post carries none for the family: a Polymarket post
 * without the `polymarket/position` topic tag, a `firefly.position` of another
 * kind, a dust or zero token holding, or a malformed payload.
 */
export function readTakeBadgeSnapshot(post: Pick<Post, 'metadata'>, target: TakeBadgeTarget): TakeBadgeSnapshot | null {
    const { attributes, tags } = post.metadata;
    switch (target.family) {
        case 'polymarket': {
            if (!parseLpt1Tags(tags).hasPosition) return null;
            const position = readLpt1Position(attributes) ?? readLpt1PositionFromTags(tags);
            if (!position || !isTakeSnapshotInEvent(position, target.markets)) return null;
            return { family: 'polymarket', position };
        }
        case 'perps': {
            const position = readFireflyPosition(attributes);
            if (position?.kind !== 'perps' || !isTakeSnapshotPerpsCoin(position.coin, target.coin)) return null;
            return {
                family: 'perps',
                position: { side: position.side, leverage: position.leverage, value: position.usdValue },
            };
        }
        case 'token': {
            const position = readFireflyPosition(attributes);
            if (position?.kind !== 'token' || !isTokenPositionVisible(position.usdValue)) return null;
            if (!target.symbol || normalizeIdentity(position.symbol) !== normalizeIdentity(target.symbol)) return null;
            return {
                family: 'token',
                holding: {
                    // toFixed: a float like 1e-7 would otherwise reach the formatter in exponent notation.
                    amount: new BigNumber(position.amount).toFixed(),
                    symbol: position.symbol,
                    usdValue: position.usdValue,
                },
            };
        }
    }
}
