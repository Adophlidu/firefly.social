import type { BetsEventDataForUI } from '#/types/prediction.js';

export interface TopOutcome {
    id: string;
    label: string;
    /** Implied probability in percent, 0..100. */
    percent: number;
}

function toPercent(price: string | undefined) {
    const value = Number.parseFloat(price ?? '');
    if (!Number.isFinite(value)) return 0;
    return Math.min(100, Math.max(0, value * 100));
}

/**
 * The most likely outcomes of an event, highest probability first.
 *
 * A grouped event (several Yes/No markets, one per option) ranks its markets by
 * their Yes price; a single-market event ranks that market's own outcomes.
 * Closed markets are skipped unless every market is closed. In a grouped event,
 * options that already read 100% are skipped too unless every option does.
 */
export function resolveTopOutcomes(event: Pick<BetsEventDataForUI, 'markets'>, count = 2): TopOutcome[] {
    const markets = event.markets ?? [];
    if (!markets.length) return [];

    if (markets.length === 1) {
        return markets[0].outcomes
            .map((outcome) => ({ id: outcome.id, label: outcome.label, percent: toPercent(outcome.price) }))
            .sort((a, b) => b.percent - a.percent)
            .slice(0, count);
    }

    const active = markets.filter((x) => !x.isClosed && !x.isResolved);
    const options = (active.length ? active : markets).map((market) => ({
        id: market.id,
        label: market.title,
        percent: toPercent(market.outcomes[0]?.price),
    }));
    // An option that rounds to 100% is as good as decided, so it says nothing about the race.
    // A fully settled event keeps its options so the result still shows.
    const undecided = active.length ? options.filter((x) => Math.round(x.percent) < 100) : [];

    return (undecided.length ? undecided : options).sort((a, b) => b.percent - a.percent).slice(0, count);
}
