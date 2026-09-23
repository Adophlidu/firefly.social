export enum PredictionRecurrence {
    FiveMinutes = '5m',
    FifteenMinutes = '15m',
    FourHours = '4h',
    Daily = 'daily',
    Hour = 'hourly',
}

/**
 * Per-kick result in a penalty shootout.
 * - 0 = pending (not yet taken)
 * - 1 = scored
 * - 2 = missed
 */
export type PenaltyKickOutcome = 0 | 1 | 2;

/**
 * Penalty-shootout data. `home`/`away` are ordered per-kick results in kick order,
 * one entry per kick taken (or pending slot) for that side. Presence of this object
 * signals the match is in (or finished via) a shootout.
 */
export interface PenaltyShootout {
    home: PenaltyKickOutcome[];
    away: PenaltyKickOutcome[];
}

export type PolymarketResponse<T extends object> =
    | T
    | {
          error: string;
      };

export type VolumeTradedResponse = PolymarketResponse<
    Array<{
        amount: number;
        bio: string;
        name: string;
        profileImage: string;
        profileImageOptimized: string;
        proxyWallet: string;
        pseudonym: string;
    }>
>;

export interface PolymarketHolder {
    proxyWallet: string;
    bio: string;
    asset: string;
    pseudonym: string;
    amount: number;
    displayUsernamePublic: boolean;
    outcomeIndex: number;
    name: string;
    profileImage: string;
    profileImageOptimized: string;
    verified: boolean;
}

export type TopHoldersResponse = PolymarketResponse<
    Array<{
        token: string;
        holders: PolymarketHolder[];
    }>
>;

export interface PolymarketMarket {
    id: string;
    question: string;
    conditionId: string;
    slug: string;
    startDate?: string;
    endDate: string;
    createdAt: string;
    liquidity: string;
    image: string;
    icon: string;
    description: string;
    outcomes: string;
    outcomePrices: string;
    volume: string;
    active: boolean;
    closed: boolean;
    new: boolean;
    negRisk: boolean;
    umaResolutionStatus: string;
    umaResolutionStatuses: string;
    groupItemTitle: string;
    groupItemThreshold: string;
    clobTokenIds: string;
    oneDayPriceChange: string;
    oneWeekPriceChange: string;
    events: PolymarketEvent[];
    orderPriceMinTickSize: string;
    bestAsk?: number;
    bestBid?: number;
    eventStartTime?: string;
    /** Sport fields */
    gameId?: number;
    sportsMarketType?: string;
    line?: number;
    teamAID?: number;
    teamBID?: number;
    teams?: PolymarketTeam[];
    groupItemRange?: string;
    closedTime?: string;
    /** Draw games: 0 home, 1 draw, 2 away (set by backend). */
    groupTypeFF?: number;
    feesEnabled?: boolean;
    feeSchedule?: {
        exponent: number;
        rate: number;
        rebateRate: number;
        takerOnly: boolean;
    };
}

export interface PolymarketSeries {
    id: string;
    slug: string;
    title: string;
    seriesType: string;
    recurrence: PredictionRecurrence;
    image: string;
    icon: string;
    active: boolean;
    closed: boolean;
    archived: boolean;
    new: boolean;
    publishedAt: string;
    createdAt: string;
    updatedAt: string;
    volume: string;
    liquidity: string;
    startDate: string;
}

export interface PolymarketTag {
    id: string;
    label: string;
    slug: string;
    forceShow: boolean;
    publishedAt: string;
    createdAt: string;
    updatedAt: string;
}

export interface PolymarketScore {
    score?: number[];
    /** Tennis tie-break points for each side, rendered as score superscripts. */
    memo?: number[];
}

export enum PolymarketScoreType {
    Unknown = 0,
    Single = 1,
    Multiple = 2,
}

export interface PolymarketLiveStreamInfo {
    livestream_url?: string;
    in_whitelist?: boolean;
    player_url?: string;
}

export interface PolymarketTeam {
    id?: number;
    name?: string;
    league?: string;
    logo?: string;
    abbreviation?: string;
    color?: string;
    record?: string;
    alias?: string;
}

export interface PolymarketSportGroupedMarket {
    sportsMarketType?: string;
    displayName?: string;
    volumeClob?: number;
    marketCount?: number;
    markets?: PolymarketSportGroupedMarketItem[];
}

export interface PolymarketSportGroupedMarketItem {
    id?: string;
    eventId?: string;
    eventSlug?: string;
    line?: number;
    groupItemThreshold?: number;
    groupItemTitle?: string;
    /** Locale-independent English original of `groupItemTitle` (set by the backend before translating).
     *  Use this when parsing game/set numbers — the translated title breaks English regexes. */
    groupItemTitleEn?: string;
    outcomes?: string[];
    outcomePrices?: string[];
    volumeClob?: number;
    slug?: string;
    clobTokenIds?: string[];
    conditionId?: string;
    resolvedResult?: number;
    umaResolutionStatus?: string;
}

export interface PolymarketSportDetail {
    slug?: string;
    eventId?: string;
    title?: string;
    teams?: PolymarketTeam[];
    childEventIds?: string[];
    eventSlugs?: string[];
    groupedMarkets?: PolymarketSportGroupedMarket[];
}

export interface PolymarketEvent {
    id: string;
    slug: string;
    title: string;
    description: string;
    startDate: string;
    creationDate: string;
    endDate: string;
    image: string;
    icon: string;
    active: boolean;
    closed: boolean;
    archived: boolean;
    new: boolean;
    liquidity: string;
    volume: string;
    openInterest: string;
    createdAt: string;
    updatedAt: string;
    negRisk: boolean;
    sortBy: string;
    markets: PolymarketMarket[];
    series: PolymarketSeries[];
    seriesSlug?: string;
    tags: PolymarketTag[];
    startTime?: string;
    eventMetadata?: {
        priceToBeat?: number;
        finalPrice?: number;
    };
    /** Sport fields */
    live?: boolean;
    ended?: boolean;
    gameId?: number;
    score?: string;
    period?: string;
    elapsed?: string;
    gameStatus?: string;
    finishedTimestamp?: string;
    spreadsMainLine?: number;
    totalsMainLine?: number;
    score_show?: PolymarketScore[];
    score_type?: PolymarketScoreType;
    period_show?: string;
    /** Per-kick penalty-shootout results (home/away). */
    penaltyShootout?: PenaltyShootout;
    /** Event-level teams (with logos). For some sports (e.g. UFC) the per-market `teams` are null and
     * `drawTeams` is empty, so this is the only source of the team logos/records. */
    teams?: PolymarketTeam[];
    drawTeams?: PolymarketTeam[];
    isDraw?: boolean;
    winResult?: number;
    leagueName?: string;
    leagueId?: string;
    sportId?: string;
    livestream_info?: PolymarketLiveStreamInfo;
    /** Campaign iframe content path (e.g. /dota-iframe) when this market belongs to a Firefly campaign. */
    activity_iframe?: string;
}

export interface PolymarketPriceHistory {
    t: number;
    p: number;
}

export type PolymarketEventResponse = PolymarketResponse<PolymarketEvent>;

export type PolymarketPriceHistoryResponse = PolymarketResponse<{
    history: PolymarketPriceHistory[];
}>;

export interface UserStatsResponse {
    trades: number;
    largestWin: number;
    views: number;
    joinDate: string;
}

export type PriceHistoryInterval = '1m' | '1w' | '1d' | '6h' | '1h' | 'max' | 'all';

export interface CryptoPrice {
    cached: boolean;
    closePrice: number | null;
    completed: boolean;
    incomplete: boolean;
    openPrice: number | null;
    timestamp: number;
}

export type CryptoPriceHistory = Array<{
    timestamp: number; // milliseconds
    value: number;
}>;
