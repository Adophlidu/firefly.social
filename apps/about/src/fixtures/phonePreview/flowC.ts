/**
 * Flow C — Predictions / Polymarket (docs/FLOWS.md).
 * Follow prediction-market orders, place Yes/No bets, claim rewards.
 */
import { PROFILES } from '#/fixtures/phonePreview/profiles.js';
import type { Author, SubTab, TopTab } from '#/fixtures/phonePreview/shared.js';

/** Position holder shown on the winnings / claim-reward card (Flow C4). */
export const PREDICTION_HOLDER: Author = {
    displayName: 'sujiyan.eth',
    initials: 'SY',
    platform: 'farcaster',
    emoji: '🦊',
    gradient: ['#f97316', '#b45309'],
};

/**
 * Fixed winning position behind the rewards banner (Flow C4). The claim flow is
 * independent of the order the user just placed — these are pre-resolved winnings.
 */
export const CLAIM_REWARD = {
    question: 'What price will Bitcoin hit in June?',
    topicEmoji: '⚽',
    side: 'Yes' as const,
    returnPct: 18.8,
    profitUsd: 893.34,
    holder: PREDICTION_HOLDER,
};

/** A price-level sub-market on the prediction detail page. */
export interface DetailMarket {
    id: string;
    label: string;
    percent: number;
    yesCents: number;
    noCents: number;
    vol: string;
}

/** Polymarket-style prediction detail page (order placement happens here). */
export const PREDICTION_DETAIL = {
    title: 'Polymarket',
    question: 'What price will Bitcoin hit in June?',
    status: 'Active',
    ranges: ['1H', '6H', '1D', '1W', '1M', 'ALL'] as const,
    activeRange: '1W',
    markets: [
        { id: 'd95', label: '95k', percent: 90, yesCents: 89.9, noCents: 10.0, vol: '$234.56m' },
        { id: 'd90', label: '90k', percent: 31, yesCents: 31.0, noCents: 69.0, vol: '$234.56m' },
        { id: 'd85', label: '85k', percent: 50, yesCents: 50.0, noCents: 50.0, vol: '$234.56m' },
        { id: 'd80', label: '80k', percent: 2, yesCents: 2.0, noCents: 98.0, vol: '$234.56m' },
        { id: 'd60', label: '60k', percent: 2, yesCents: 2.0, noCents: 98.0, vol: '$234.56m' },
    ] as DetailMarket[],
    volume: '$123,456,789',
    openInterest: '$3,456,789',
    categories: ['2025 Predictions', 'Crypto', 'Crypto Prices', 'Bitcoin', 'BTC'],
    description:
        'This market resolves based on the highest price Bitcoin reaches in June, according to the consensus of credible reporting. If there is any ambiguity in the results, the market will resolve according to official pricing data. The primary resolution source for this market is a consensus of major exchanges.',
};

export interface PredictionMarket {
    id: string;
    author: Author;
    timestamp: string;
    /** USD size of the order the followed user placed. */
    orderUsd: number;
    question: string;
    topicEmoji: string;
    position: { side: 'Yes' | 'No'; priceCents: number; shares: number };
    /** Current market odds in cents (yes + no ≈ 100). */
    odds: { yes: number; no: number };
    volume: { yes: string; no: string };
}

export interface FlowC {
    activeTopTab: TopTab;
    activeSubTab: SubTab;
    rewardBanner: { idle: string; claimed: string; rewardAmount: number };
    markets: PredictionMarket[];
}

export const FLOW_C: FlowC = {
    activeTopTab: 'Following',
    activeSubTab: 'Predictions',
    rewardBanner: {
        idle: 'Settled · Your proceeds are ready →',
        claimed: '✓ Rewards claimed',
        rewardAmount: 2.4,
    },
    markets: [
        {
            id: 'm1',
            author: PROFILES.luna,
            timestamp: '4d',
            orderUsd: 10,
            question: 'What price will Bitcoin hit in June?',
            topicEmoji: '₿',
            position: { side: 'Yes', priceCents: 31, shares: 31 },
            odds: { yes: 48.5, no: 51.5 },
            volume: { yes: '$417.35K', no: '$443.16K' },
        },
        {
            id: 'm2',
            author: PROFILES.satoshijr,
            timestamp: '5d',
            orderUsd: 4629.11,
            question: 'DeepSeek V4 released by March 31?',
            topicEmoji: '🤖',
            position: { side: 'Yes', priceCents: 50, shares: 9258 },
            odds: { yes: 50, no: 50 },
            volume: { yes: '$1.2M', no: '$1.2M' },
        },
        {
            id: 'm3',
            author: PROFILES.mochi,
            timestamp: '6d',
            orderUsd: 250,
            question: 'Will ETH close above $4,000 this quarter?',
            topicEmoji: '💎',
            position: { side: 'No', priceCents: 42, shares: 595 },
            odds: { yes: 57, no: 43 },
            volume: { yes: '$2.8M', no: '$2.1M' },
        },
    ],
};
