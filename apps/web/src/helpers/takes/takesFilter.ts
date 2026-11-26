import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import type { TakeTarget } from '#/helpers/takes/take.js';
import {
    resolveTakeBadgeSource,
    resolveTakeBadgeTarget,
    type TakeBadgeTarget,
    type TakeLiveBadgeState,
    type TakePolymarketPosition,
} from '#/helpers/takes/takeBadges.js';

/**
 * The Takes tab filter (FW-8380): "Only users with positions" plus a market
 * outcome selector on prediction pages. The Lens query cannot filter by
 * either, so these pure functions decide per loaded post.
 */

/** One outcome of one market: `{conditionId, outcomeIndex}`. */
interface TakesOutcomeFilter {
    conditionId: string;
    outcomeIndex: number;
}

export interface TakesFilter {
    onlyWithPositions: boolean;
    /** Prediction pages: Takes about this market outcome. */
    outcome: TakesOutcomeFilter | null;
}

export const EMPTY_TAKES_FILTER: TakesFilter = { onlyWithPositions: false, outcome: null };

export function isTakesFilterActive(filter: TakesFilter): boolean {
    return filter.onlyWithPositions || !!filter.outcome;
}

/** Whether the post's author live position is needed to decide the filter. */
export function needsTakeLiveState(filter: TakesFilter, context: Ltp1Context | null): boolean {
    if (filter.onlyWithPositions) return true;
    // Only trade Takes name their market; any other post matches an outcome through what its author holds.
    return !!filter.outcome && context?.type !== 'polymarket-trade';
}

/** The page's own target as a badge target, for legacy comments without an LTP-1 context. */
export function resolvePageBadgeTarget(target: TakeTarget | undefined): TakeBadgeTarget | null {
    if (!target) return null;

    switch (target.type) {
        case 'polymarket-event':
            return target.markets
                ? { family: 'polymarket', eventId: target.eventId, markets: target.markets }
                : { family: 'polymarket', eventId: target.eventId };
        case 'perps-market':
            return { family: 'perps', coin: target.coin };
        case 'token':
            return resolveTakeBadgeTarget({
                type: 'onchain-asset',
                id: target.assetId,
                categories: [],
                network: '',
                asset: {
                    kind: 'fungible-token',
                    standard: '',
                    assetId: target.assetId,
                    name: '',
                    ...(target.symbol ? { symbol: target.symbol } : {}),
                },
            });
    }
}

/**
 * The target a Take's snapshot is checked against on a page: the Take's own,
 * with the event's markets taken from the page's target when both name the same
 * Polymarket event (what `TakeAuthorBadge` reads from the event page).
 */
export function resolveTakeSnapshotTarget(
    takeTarget: TakeBadgeTarget | null,
    pageTarget: TakeBadgeTarget | null,
): TakeBadgeTarget | null {
    if (takeTarget?.family !== 'polymarket' || takeTarget.markets) return takeTarget;
    if (pageTarget?.family !== 'polymarket' || pageTarget.eventId !== takeTarget.eventId || !pageTarget.markets) {
        return takeTarget;
    }
    return { ...takeTarget, markets: pageTarget.markets };
}

export type TakeFilterVerdict = 'keep' | 'drop' | 'pending';

/** Structural slice of the live badge data (`services/getTakeLiveBadge`) the filter reads. */
interface TakeLiveDataLike {
    family: string;
    positions?: TakePolymarketPosition[];
}

function holdsOutcome(live: TakeLiveBadgeState<TakeLiveDataLike>, outcome: TakesOutcomeFilter): boolean {
    if (live.status !== 'loaded') return false;
    return (live.data?.positions ?? []).some(
        (position) => position.conditionId === outcome.conditionId && position.outcomeIndex === outcome.outcomeIndex,
    );
}

/**
 * Keep, drop, or wait for the author lookup. "Only users with positions" keeps
 * what shows a badge (`resolveTakeBadgeSource`: an author without a Firefly
 * wallet has none, whatever the post's snapshot says), but waits while the
 * lookup is pending so a post never shows up and then disappears.
 */
export function resolveTakeFilterVerdict({
    filter,
    context,
    live,
    hasSnapshot,
}: {
    filter: TakesFilter;
    context: Ltp1Context | null;
    live: TakeLiveBadgeState<TakeLiveDataLike>;
    hasSnapshot: boolean;
}): TakeFilterVerdict {
    let pending = false;

    if (filter.outcome) {
        if (context?.type === 'polymarket-trade') {
            const { trade } = context;
            if (
                trade.conditionId !== filter.outcome.conditionId ||
                trade.outcomeIndex !== filter.outcome.outcomeIndex
            ) {
                return 'drop';
            }
        } else if (live.status === 'pending') {
            pending = true;
        } else if (!holdsOutcome(live, filter.outcome)) {
            return 'drop';
        }
    }

    if (filter.onlyWithPositions) {
        if (live.status === 'pending') pending = true;
        else if (resolveTakeBadgeSource(live, hasSnapshot) === 'none') return 'drop';
    }

    return pending ? 'pending' : 'keep';
}

/**
 * The posts to show: the kept ones up to the first undecided post. Stopping
 * there keeps the list in feed order and append-only while lookups resolve.
 */
export function selectFilteredTakes<T>(items: T[], verdicts: TakeFilterVerdict[]): { visible: T[]; pending: boolean } {
    const visible: T[] = [];
    for (let i = 0; i < items.length; i += 1) {
        const verdict = verdicts[i];
        if (verdict === 'pending') return { visible, pending: true };
        if (verdict === 'keep') visible.push(items[i]);
    }

    return { visible, pending: false };
}

/** Minimal market shape for the outcome selector. */
interface OutcomeMarketLike {
    conditionId: string;
    title: string;
    groupItemTitle?: string;
    outcomes: Array<{ label?: string }>;
}

export interface TakesOutcomeOption extends TakesOutcomeFilter {
    /** `{market} - {outcome}`, e.g. `Total: O/U 5.5 - Over`. */
    label: string;
}

/** Every outcome of every market of the event, labelled as the design shows them. */
export function listTakeOutcomeOptions(markets: OutcomeMarketLike[] | undefined): TakesOutcomeOption[] {
    return (markets ?? []).flatMap((market) =>
        market.outcomes.map((outcome, outcomeIndex) => ({
            conditionId: market.conditionId,
            outcomeIndex,
            label: `${market.groupItemTitle || market.title} - ${outcome.label ?? ''}`.trim(),
        })),
    );
}
