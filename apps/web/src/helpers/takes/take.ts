import { Source } from '@dimensiondev/enums';
import { BigNumber } from 'bignumber.js';

import { resolveLtp1AssetAddress, resolveLtp1EvmChainId } from '#/helpers/ltp1/assets.js';
import {
    type Ltp1Context,
    type Ltp1PerpTradeAction,
    readLtp1Context,
    resolveLtp1SwapKind,
} from '#/helpers/ltp1/contexts.js';
import type { SwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';
import type { TakeBadgeEventMarket } from '#/helpers/takes/takeBadges.js';
import type { SwapToken } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { BetsEventDataForUI, BetsMarketDataForUI } from '#/types/prediction.js';
import type { PriceRecord } from '#/types/token.js';

/**
 * Take helpers: a Take is a Lens post published from the Firefly app that
 * carries a readable LTP-1 context (FW-8380). These pure functions turn the
 * parsed context into what the Take cell and its quoted cards render.
 */

/**
 * The Firefly app's Lens app address; Lens posts carry it as `post.app.address`.
 *
 * Deliberately a constant, not `NEXT_PUBLIC_LENS_APP_ADDRESS`. That env value is
 * the app web signs the user's own Lens account into (`loginLensProfile`,
 * `createLensAccount`); it is optional with no default. Takes are published by
 * the Firefly Lens account, whose session the backend issues
 * (`fetchFireflyLensSession`), so the app on a Take is set by the backend, not by
 * this deployment's env. Both name this app where the env value is set today; a
 * deployment that changes or leaves out the env value must still recognise Takes.
 * Lower-case: the check below lower-cases the post's address.
 */
export const FIREFLY_LENS_APP_ADDRESS = '0x2f205d5bbdb60c170adf81fb6c0f2f79331f3fae';

export function isFireflyLensAppPost(post: Pick<Post, 'source' | 'sendFrom'>): boolean {
    return post.source === Source.Lens && post.sendFrom?.id?.toLowerCase() === FIREFLY_LENS_APP_ADDRESS;
}

/** The post's LTP-1 context when it is a Take; null for any other post. */
export function readTakeContext(post: Pick<Post, 'source' | 'sendFrom' | 'metadata'>): Ltp1Context | null {
    if (!isFireflyLensAppPost(post)) return null;
    return readLtp1Context(post.metadata.attributes);
}

/**
 * A row of a Takes list: a Take with its parsed context, or a post the list
 * may show only as a plain comment.
 */
export type TakeListItem = { kind: 'take'; post: Post; context: Ltp1Context } | { kind: 'comment'; post: Post };

/**
 * The trust rule every Takes list applies, in one place: a post is a Take only
 * when the Firefly Lens app published it and its LTP-1 context parses
 * (`readTakeContext`). Anything else is at most a plain comment: a legacy `lpt1`
 * comment, a Firefly-app post whose context does not parse, or another app's
 * post that carries LTP-1 tags. Feeds keep only the Takes; a surface lists the
 * comments too. The context is parsed here once and carried to the filter and
 * the cell.
 */
export function toTakeListItem(post: Post): TakeListItem {
    const context = readTakeContext(post);
    return context ? { kind: 'take', post, context } : { kind: 'comment', post };
}

/** The item's context when it is a Take; null for a plain comment. */
export function getTakeListItemContext(item: TakeListItem): Ltp1Context | null {
    return item.kind === 'take' ? item.context : null;
}

/**
 * The context the post detail page presents the post as a Take with. Behind the
 * Takes switch (`FEATURE_FLAGS.takes`): with it off, a Take reached by URL is
 * shown as the plain Lens post it is.
 */
export function readTakeDetailContext(
    post: Pick<Post, 'source' | 'sendFrom' | 'metadata'>,
    takesEnabled: boolean,
): Ltp1Context | null {
    return takesEnabled ? readTakeContext(post) : null;
}

/** The page a detail-page Takes tab belongs to; Takes about it drop their market/asset card. */
export type TakeTarget =
    | {
          type: 'polymarket-event';
          eventId: string;
          /** The event's markets: a legacy position snapshot must name one (`readTakeBadgeSnapshot`). */
          markets?: readonly TakeBadgeEventMarket[];
      }
    | { type: 'perps-market'; coin: string }
    | {
          type: 'token';
          /** The asset a Take published from the page is about. */
          assetId: string;
          /** Every asset the page lists Takes about (one per chain of a multi-chain coin). */
          assetIds: readonly string[];
          /** The page token's symbol: a token position snapshot must carry it (`readTakeBadgeSnapshot`). */
          symbol?: string;
      };

/**
 * Whether the context's card would repeat the page it is shown on. Only the
 * market and asset cards can; trade Takes always keep their trade row.
 */
export function isTakeAboutTarget(context: Ltp1Context, target: TakeTarget | undefined): boolean {
    if (!target) return false;

    switch (context.type) {
        case 'polymarket-market':
            return target.type === 'polymarket-event' && context.market.id === target.eventId;
        case 'hyperliquid-perp-market':
            return target.type === 'perps-market' && context.coin === target.coin;
        case 'onchain-asset':
            return target.type === 'token' && target.assetIds.includes(context.asset.assetId);
        default:
            return false;
    }
}

/**
 * Whether a Take is about one of a token page's assets: an asset Take about it,
 * or a swap with it on either side. Label tags (`ltp1/ticker/…`) only name a
 * symbol, so the page checks the context's asset id before showing a Take.
 */
export function isTakeAboutTokenAssets(context: Ltp1Context, assetIds: readonly string[]): boolean {
    switch (context.type) {
        case 'onchain-asset':
            return assetIds.includes(context.asset.assetId);
        case 'token-swap':
            return assetIds.includes(context.fromAsset.assetId) || assetIds.includes(context.toAsset.assetId);
        default:
            return false;
    }
}

/**
 * Hyperliquid `dir` ("Open Long", "Close Short", "Long > Short"): the last word
 * is the resulting direction, as the Android reader reads it.
 */
export function resolvePerpsTradeDirection(dir: string): 'long' | 'short' | null {
    const last = dir.trim().split(/\s+/).at(-1)?.toLowerCase();
    return last === 'long' || last === 'short' ? last : null;
}

/** The perps activity feed's action values, so the Take sentence shares its labels. */
export type PerpsTradeActionLabel = 'Open' | 'Close' | 'Increased' | 'Reduced' | 'Flip';

const ACTION_LABELS: Record<Ltp1PerpTradeAction, PerpsTradeActionLabel> = {
    open: 'Open',
    close: 'Close',
    increased: 'Increased',
    reduced: 'Reduced',
    reversed: 'Flip',
};

/**
 * The trade's action: the context's `action` when present, otherwise `dir`'s
 * first word, which can only tell an open from a close.
 */
export function resolvePerpsTradeAction(trade: {
    action?: Ltp1PerpTradeAction;
    dir: string;
}): PerpsTradeActionLabel | null {
    if (trade.action) return ACTION_LABELS[trade.action];
    const first = trade.dir.trim().split(/\s+/)[0]?.toLowerCase();
    if (first === 'open') return 'Open';
    if (first === 'close') return 'Close';
    return null;
}

/** The direction before a reversal: `dir` "Long > Short" gives `long`; null for any other `dir`. */
export function resolvePerpsTradeFromDirection(dir: string): 'long' | 'short' | null {
    const match = /^(long|short)\s*>\s*(?:long|short)$/i.exec(dir.trim());
    return match ? (match[1].toLowerCase() as 'long' | 'short') : null;
}

/** Fill notional in USD: `px × |sz|`, or null when either is not a number. */
export function resolvePerpsTradeNotional(px: string, sz: string): string | null {
    const notional = new BigNumber(px).multipliedBy(new BigNumber(sz).abs());
    return notional.isFinite() ? notional.toFixed() : null;
}

type Ltp1TokenSwapContext = Extract<Ltp1Context, { type: 'token-swap' }>;
type Ltp1SwapAsset = Ltp1TokenSwapContext['fromAsset'];

/** The shape `SwapActivityHeader` renders, built from a token-swap context. */
export interface Ltp1SwapSentence {
    activity: {
        from_token: SwapToken;
        to_token: SwapToken;
        dex_name: string;
        dex_logo: string;
        router_address: string;
    };
    presentation: SwapActivityPresentation;
}

function toSwapToken(asset: Ltp1SwapAsset, usdValue: string | undefined): SwapToken {
    const amount = new BigNumber(asset.quantity.display || 0);
    const value = usdValue ? new BigNumber(usdValue) : null;
    const price = value && amount.isGreaterThan(0) ? value.dividedBy(amount) : null;
    return {
        logo: '',
        symbol: asset.symbol,
        name: asset.name,
        decimal: asset.decimals,
        amount_num: asset.quantity.display,
        amount_str: asset.quantity.display,
        amount_usd: usdValue ?? '',
        price: price?.isFinite() ? price.toFixed() : '',
        history_price: price?.isFinite() ? price.toFixed() : null,
        address: resolveLtp1AssetAddress(asset.assetId) ?? '',
    };
}

/** Human DEX label from the context `platform` slug (`uniswap-v3` → `Uniswap V3`). */
export function formatLtp1PlatformName(platform: string | undefined): string {
    if (!platform) return '';
    return platform
        .split('-')
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

export function toLtp1SwapSentence(context: Ltp1TokenSwapContext): Ltp1SwapSentence {
    const kind = resolveLtp1SwapKind(context);
    const from = toSwapToken(context.fromAsset, context.usdValue);
    const to = toSwapToken(context.toAsset, context.usdValue);
    const targetToken = kind === 'sell' ? from : to;
    return {
        activity: {
            from_token: from,
            to_token: to,
            dex_name: formatLtp1PlatformName(context.platform),
            dex_logo: '',
            router_address: context.executionPlatform?.address ?? '',
        },
        presentation: {
            kind,
            isLegacy: false,
            targetToken,
            targetChainId:
                resolveLtp1EvmChainId(targetToken === from ? context.fromAsset.assetId : context.toAsset.assetId) ?? 0,
            cardMode: 'none',
            showTrade: true,
        },
    };
}

/** Hyperliquid candles (`t` open time ms, `c` close) → the sparkline's price records; bad rows dropped. */
export function toPerpsSparklineRecords(candles: Array<{ t: number; c: string }>): PriceRecord[] {
    return candles
        .map((candle) => ({ date: candle.t, value: Number(candle.c) }))
        .filter((record) => Number.isFinite(record.date) && Number.isFinite(record.value));
}

type Ltp1PolymarketTradeContext = Extract<Ltp1Context, { type: 'polymarket-trade' }>;

/** What a prediction trade card shows and whether its `Trade` may place an order. */
export interface TakePolymarketTradeView {
    title: string;
    icon: string;
    outcome: string;
    /** The live market `Trade` opens; null keeps the card to an event link. */
    market: BetsMarketDataForUI | null;
}

/**
 * The context's title and outcome are written by the author's client, so once
 * the event has loaded the card shows the live market `Trade` opens instead.
 * A condition id or outcome the event does not list gets no order action.
 */
export function resolveTakePolymarketTradeView(
    context: Pick<Ltp1PolymarketTradeContext, 'market' | 'trade'>,
    event: Pick<BetsEventDataForUI, 'markets' | 'image'> | null | undefined,
): TakePolymarketTradeView {
    const { market, trade } = context;
    const fallback = { title: market.title, icon: market.icon || trade.icon, outcome: trade.outcome, market: null };
    if (!event) return fallback;

    const live = event.markets.find((item) => item.conditionId === trade.conditionId);
    const outcome = live?.outcomes[trade.outcomeIndex]?.label;
    if (!live || !outcome) return fallback;

    return { title: live.title, icon: live.image || event.image || fallback.icon, outcome, market: live };
}

/**
 * The swap sentence with the assets' looked-up symbols (`undefined` loading,
 * `null` unresolved) in place of the context's text where known. `Trade`
 * preselects the context's addresses, so it is offered only once both assets
 * resolved: the sentence then names the tokens the swap opens with.
 */
export function resolveTakeSwapView(
    context: Ltp1TokenSwapContext,
    symbols: { from: string | null | undefined; to: string | null | undefined },
): { sentence: Ltp1SwapSentence; canTrade: boolean } {
    const sentence = toLtp1SwapSentence(context);
    const from = symbols.from
        ? { ...sentence.activity.from_token, symbol: symbols.from }
        : sentence.activity.from_token;
    const to = symbols.to ? { ...sentence.activity.to_token, symbol: symbols.to } : sentence.activity.to_token;
    const targetToken = sentence.presentation.targetToken === sentence.activity.from_token ? from : to;
    return {
        sentence: {
            activity: { ...sentence.activity, from_token: from, to_token: to },
            presentation: { ...sentence.presentation, targetToken },
        },
        canTrade: !!symbols.from && !!symbols.to,
    };
}
