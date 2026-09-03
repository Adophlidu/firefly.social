import { createBetEventPath } from '#/helpers/createBetEventPath.js';
import type { BetsEventDataForUI, BetsMarketDataForUI, BetsMarketOutcome } from '#/types/prediction.js';

// Fallback per spec: open the Prediction Profile instead of a market order panel.
export const PREDICTION_PROFILE_WALLET_PATH = '/bet';

// A top outcome at >= 99.5% is effectively decided — excluded from leading-market selection.
const DECIDED_PRICE_THRESHOLD = 0.995;

function toPrice(outcome: BetsMarketOutcome): number {
    const price = Number(outcome.price);
    return Number.isFinite(price) ? price : 0;
}

interface EligibleMarket {
    market: BetsMarketDataForUI;
    /** Carried separately so the guaranteed-present slug is typed non-optional downstream. */
    slug: string;
    /** Index of the market's highest-priced outcome (the outcome to pre-select for buying). */
    outcomeIndex: number;
    /** Highest outcome price — the score used to rank markets within an event. */
    topPrice: number;
}

function toEligibleMarket(market: BetsMarketDataForUI): EligibleMarket | null {
    const { slug } = market;
    if (!slug || market.isResolved || market.isClosed || market.active === false) return null;
    if (market.outcomes.length === 0) return null;

    // Score by the highest-priced outcome across ALL outcomes — a binary market decided for No
    // (Yes 0.4% / No 99.6%) must be excluded exactly like one decided for Yes.
    let argmaxIndex = 0;
    let topPrice = toPrice(market.outcomes[0]);
    market.outcomes.forEach((outcome, index) => {
        const price = toPrice(outcome);
        if (price > topPrice) {
            argmaxIndex = index;
            topPrice = price;
        }
    });
    if (topPrice >= DECIDED_PRICE_THRESHOLD) return null;
    // Binary markets: outcomes[0] is "Yes" by codebase convention, so outcome=0 + side=buy = Buy Yes.
    // Multi-outcome markets have no "Yes" — pre-select the highest-priced outcome instead.
    return { market, slug, outcomeIndex: market.outcomes.length > 2 ? argmaxIndex : 0, topPrice };
}

/**
 * Resolve the in-wallet path for opening the Firefly Wallet from a prediction event page (FW-8151):
 * the single market's order panel pre-set to Buy/Yes, or — on a multi-market event — the leading
 * (highest top-outcome price) still-open market's. Decided, resolved, closed or archived events
 * fall back to the Prediction Profile.
 */
export function getEventContextualWalletPath(event: BetsEventDataForUI): string {
    // `ended` mirrors Gamma's event-level active=false (formatEvents.ts) and can lag behind the
    // per-market resolved/closed flags — an ended event never gets a buy-panel deep-link.
    if (event.closed || event.archived || event.status === 'ended') return PREDICTION_PROFILE_WALLET_PATH;

    const eligibleMarkets = event.markets.map(toEligibleMarket).filter((market): market is EligibleMarket => !!market);
    if (eligibleMarkets.length === 0) return PREDICTION_PROFILE_WALLET_PATH;

    // Rank by top outcome price so the most-likely-to-trade market wins (reduce over a single
    // candidate returns it unchanged).
    const leading = eligibleMarkets.reduce((best, current) => (current.topPrice > best.topPrice ? current : best));

    const outcome = leading.market.outcomes[leading.outcomeIndex];
    // Merged 3-way sport moneylines keep the home leg's market slug but give every outcome its own
    // binary market slug — those must deep-link into their own market (outcome 0), mirroring
    // SportBuyButtons. Regular markets have no outcome slugs and are unaffected.
    if (outcome?.slug) {
        return createBetEventPath(outcome.slug, {
            outcome: 0,
            side: 'buy',
            eventSlug: event.slug ?? event.id,
            conditionId: leading.market.conditionId,
        });
    }
    return createBetEventPath(leading.slug, {
        outcome: leading.outcomeIndex,
        side: 'buy',
        eventSlug: event.slug ?? event.id,
        conditionId: leading.market.conditionId,
    });
}
