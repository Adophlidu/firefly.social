import type { PredictionPlatform } from '@dimensiondev/enums';

export interface OpinionMarketDetail {
    title: string;
    titleShort: string;
    topicId: number;
    totalPrice: string;
    volume: string;
    volume7d: string;
    volume24h: string;
    /**
     * 4-resolved, 3-resolving, 2-activated, else-created
     */
    status: number;
    thumbnailUrl: string;
    cutoffTime: number;
    yesLabel: string;
    yesMarketPrice: string;
    yesPos: string;
    yesRemainToken: string;
    noLabel: string;
    noMarketPrice: string;
    noPos: string;
    noRemainToken: string;
    conditionId: string;
    rules: string;
    questionId: string;
    resultPos: string;
    createTime: number; // timestamp in seconds
    childList?: Array<Omit<OpinionMarketDetail, 'childList'>>;
}

export interface PolymarketProfileData {
    balance: number;
    buy_count: number;
    cash_balance: number;
    gains: number;
    join1year: string;
    join_time: number;
    losses: number;
    notfill_balance: number;
    notfill_pnl: number;
    pnl: number;
    pnl1m: string;
    pnl100: string;
    pnl_rate: number;
    position_traded: number;
    proxy: string;
    sell_count: number;
    shares: number;
    total_count: number;
    wallet: string;
    win_rate: number;
    win_rate67: string;
    platform_avatar: string;
    platform_name: string;
}

export interface BetPortfolioItem {
    platform: PredictionPlatform;
    wallet: string;
    proxy: string;
    /** url */
    platform_avatar: string;
    platform_name: string;
    pnl: number;
    cash_balance: number;
    balance: number;
    notfill_balance: number;
    volume?: number;
}

export interface BetsMarketOutcome {
    id: string;
    label: string;
    price: string;
    rate?: string;
    bestAsk?: string;
    bestBid?: string;
}

export interface BetsMarketResolveStatus {
    outcomeId: string;
    status: string;
}

export interface BetsMarketDataForUI {
    id: string;
    conditionId: string;
    questionId: string;
    title: string;
    volume: string;
    isResolved: boolean;
    isClosed: boolean;
    createTime: number;
    resolvedOutcomeId?: string;
    slug?: string;
    image?: string;
    outcomes: BetsMarketOutcome[];
    statusList?: BetsMarketResolveStatus[];
    bestAsk?: number;
    bestBid?: number;
    // Additional fields for BetItem compatibility
    question?: string;
    active?: boolean;
    groupItemTitle?: string;
    groupItemThreshold?: string;
}

export interface BetsEventTagForUI {
    id: string;
    label: string;
    slug?: string;
}

export interface BetsEventDataForUI {
    id: string;
    title: string;
    image?: string;
    endTime: number;
    isSingleEvent: boolean;
    platform: PredictionPlatform;
    status: 'active' | 'ended';
    markets: BetsMarketDataForUI[];
    tags?: BetsEventTagForUI[];
    description?: string;
    volume: string;
    // Additional fields for BetItem compatibility
    slug?: string;
    icon?: string;
    closed?: boolean;
    archived?: boolean;
    sortBy?: string;
    series?: Array<{ recurrence?: string }>;
    startDate?: string;
}
