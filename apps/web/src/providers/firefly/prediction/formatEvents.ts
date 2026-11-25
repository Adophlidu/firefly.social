import { BetsMarketResolveStatus, PredictionPlatform } from '@dimensiondev/enums';
import { getPolymarketOutcomeIds } from '@dimensiondev/polymarket/outcomeIds';
import type {
    PolymarketEvent,
    PolymarketSportDetail,
    PolymarketSportGroupedMarketItem,
} from '@dimensiondev/polymarket/types';
import { PredictionRecurrence } from '@dimensiondev/polymarket/types';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { first, isNil, last } from 'lodash-es';

import { resolveSportData } from '#/helpers/prediction/polymarket/resolveSportData.js';
import { matchesTeamLabel } from '#/helpers/prediction/sportScoreUtils.js';
import { resolveCryptoFromPolymarketEvent } from '#/providers/firefly/prediction/resolveCryptoFromPolymarketEvent.js';
import { getPredictionRecurrenceFromPolymarketEvent } from '#/providers/prediction/polymarket/resolveCryptoUpDownFromEvent.js';
import type { OpinionMarketDetail } from '#/providers/types/Firefly.js';
import type { BetsEventDataForUI, BetsMarketDataForUI, SportTeam } from '#/types/prediction.js';

function filterAndSortPolymarketMarkets(detail: PolymarketEvent) {
    const markets = (detail.markets || []).filter((market) => market.active);
    try {
        if (detail.sortBy === 'price') {
            markets.sort((a, b) => {
                const aPrices = parseJson<string[]>(a.outcomePrices);
                const bPrices = parseJson<string[]>(b.outcomePrices);
                const aPrice = first(aPrices) || '0';
                const bPrice = first(bPrices) || '0';
                return Number.parseFloat(bPrice) - Number.parseFloat(aPrice);
            });
        } else {
            markets.sort((a, b) => {
                const aThreshold = a.groupItemThreshold || '0';
                const bThreshold = b.groupItemThreshold || '0';
                return Number.parseFloat(aThreshold) - Number.parseFloat(bThreshold);
            });
        }

        return markets;
    } catch {
        return markets;
    }
}

function sortMarkets(markets: BetsMarketDataForUI[]) {
    return [
        ...markets.filter((market) => !market.isResolved && !market.isClosed),
        ...markets.filter((market) => market.isResolved || market.isClosed),
    ];
}

function fixRecurrence(recurrence: PredictionRecurrence, startTime?: string, endDate?: string) {
    if (!startTime || !endDate) return recurrence;

    if (recurrence !== PredictionRecurrence.Daily) return recurrence;

    const diff = new Date(endDate).getTime() - new Date(startTime).getTime();
    const diffHours = diff / (1000 * 60 * 60);
    const diffDays = diffHours / 24;

    if (diffDays < 1 && diffHours === 4) return PredictionRecurrence.FourHours;

    return recurrence;
}

// Slug suffixes that mark the middle outcome of a 3-way market (Draw / Neither / No Score).
const MIDDLE_SLUG_SUFFIXES = new Set(['draw', 'neither', 'noscore', 'no-score']);

/**
 * Classify a binary leg of a 3-way market as home / away / middle.
 *
 * The sport-detail API localizes `groupItemTitle` (e.g. "卡塔尔" / "瑞士" / "两者都不"),
 * so matching it against the English team name (from Gamma) breaks in non-English locales
 * and the merge silently falls through to a 2-button Yes/No layout. The slug is
 * locale-independent and encodes the side as its last segment:
 *   - sport-detail soccer: ...-home / ...-away / ...-draw / ...-neither
 *   - Gamma moneyline:     ...-{team-abbreviation} / ...-draw
 * Detect by slug suffix first, then fall back to title matching so legacy English titles
 * keep working.
 */
function classifyThreeWayLeg(
    market: BetsMarketDataForUI,
    homeTeam: SportTeam,
    awayTeam: SportTeam,
): 'home' | 'away' | 'middle' {
    const slugSuffix = market.slug?.toLowerCase().split('-').pop()?.trim() ?? '';
    if (slugSuffix === 'home') return 'home';
    if (slugSuffix === 'away') return 'away';
    if (MIDDLE_SLUG_SUFFIXES.has(slugSuffix)) return 'middle';
    if (matchesTeamLabel(homeTeam, slugSuffix)) return 'home';
    if (matchesTeamLabel(awayTeam, slugSuffix)) return 'away';

    const title = market.groupItemTitle || market.title;
    if (matchesTeamLabel(homeTeam, title)) return 'home';
    if (matchesTeamLabel(awayTeam, title)) return 'away';
    return 'middle';
}

/**
 * Generic 3-way merge for markets that come as separate binary markets (one per outcome).
 * The sport detail API returns home/draw/away as individual markets with Yes/No outcomes.
 * This merges them into a single market with 3 outcomes (Team1/Draw/Team2).
 */
function mergeThreeWayMarketsOfType(
    markets: BetsMarketDataForUI[],
    homeTeam: SportTeam,
    awayTeam: SportTeam,
    marketType: string,
): BetsMarketDataForUI[] {
    const matchedIndices: number[] = [];
    const matchedMarkets: BetsMarketDataForUI[] = [];
    const normalizedType = marketType.toLowerCase();

    markets.forEach((m, i) => {
        if (m.sportsMarketType?.toLowerCase() === normalizedType) {
            matchedIndices.push(i);
            matchedMarkets.push(m);
        }
    });

    if (matchedMarkets.length < 3) return markets;

    let homeMarket: BetsMarketDataForUI | undefined;
    let drawMarket: BetsMarketDataForUI | undefined;
    let awayMarket: BetsMarketDataForUI | undefined;

    for (const m of matchedMarkets) {
        const side = classifyThreeWayLeg(m, homeTeam, awayTeam);
        if (side === 'home') {
            homeMarket = m;
        } else if (side === 'away') {
            awayMarket = m;
        } else {
            // The middle outcome (Draw / Neither / No Score / …).
            drawMarket = m;
        }
    }

    if (!homeMarket || !drawMarket || !awayMarket) return markets;

    // Moneyline draw titles from Gamma are messy (e.g. "Draw (Qatar vs. Switzerland)"),
    // so keep a clean "Draw" label there. Soccer grouped types carry a clean groupItemTitle
    // ("Draw", "Neither", …) — use it so the middle button shows the right label.
    const isMoneyline = normalizedType === 'moneyline';
    const drawLabel = isMoneyline ? 'Draw' : drawMarket.groupItemTitle || drawMarket.title || 'Draw';

    const combined: BetsMarketDataForUI = {
        id: homeMarket.id,
        slug: homeMarket.slug,
        conditionId: homeMarket.conditionId,
        questionId: homeMarket.questionId,
        title: homeMarket.title,
        volume: matchedMarkets.reduce((sum, m) => sum + Number.parseFloat(m.volume || '0'), 0).toString(),
        isResolved: matchedMarkets.every((m) => m.isResolved),
        isClosed: matchedMarkets.every((m) => m.isClosed),
        createTime: homeMarket.createTime,
        resolvedOutcomeId: homeMarket.resolvedOutcomeId,
        image: homeMarket.image,
        outcomes: [
            {
                id: homeMarket.outcomes[0]?.id || '',
                label: homeTeam.abbreviation?.toUpperCase() || homeTeam.name || 'Home',
                price: homeMarket.outcomes[0]?.price || '0',
                slug: homeMarket.slug,
            },
            {
                id: awayMarket.outcomes[0]?.id || '',
                label: awayTeam.abbreviation?.toUpperCase() || awayTeam.name || 'Away',
                price: awayMarket.outcomes[0]?.price || '0',
                slug: awayMarket.slug,
            },
            {
                id: drawMarket.outcomes[0]?.id || '',
                label: drawLabel,
                price: drawMarket.outcomes[0]?.price || '0',
                slug: drawMarket.slug,
            },
        ],
        statusList: homeMarket.statusList,
        bestAsk: homeMarket.bestAsk,
        bestBid: homeMarket.bestBid,
        sportsMarketType: homeMarket.sportsMarketType,
        originalMoneylineMarkets: matchedMarkets,
    };

    const result = [...markets];
    for (let i = matchedIndices.length - 1; i >= 0; i -= 1) {
        result.splice(matchedIndices[i], 1);
    }

    result.splice(matchedIndices[0], 0, combined);
    return result;
}

/** Extract a game/map number from the locale-independent slug segment.
 *  Polymarket market slugs keep an English "-gameN-" / "-gameN" (or "-game-N-") segment even
 *  when the title is translated (zh "游戏4一血？"), so this is locale-safe — unlike the
 *  groupItemTitle/question text, which the sport-detail API translates per locale.
 *  Returns the digit string, or undefined if the slug carries no game/map number. */
function gameNumberFromSlug(slug?: string): string | undefined {
    return slug?.toLowerCase().match(/(?:^|-)(?:game|map)-?(\d+)(?:-|$)/)?.[1];
}

/** Series-level market types that belong in the default "Series Lines" / "Game Lines" tab and
 *  must NOT be game-prefixed. `child_moneyline` (per-game winner) is the key case: it renders as
 *  ONE section with a line switcher in Series Lines, not split across Game N tabs. Shared by
 *  formatPolymarketEvent (to skip prefixing) and mergeSportGroupedMarkets (to keep un-prefixed). */
const SERIES_TYPES = new Set([
    // Standard series types
    'total_games',
    'total_maps',
    'total_sets',
    'game_winner',
    'game_handicap',
    'map_winner',
    'map_handicap',
    'totals',
    'spreads',
    // Per-game winner displayed as a single section with line switcher in Series Lines tab
    'child_moneyline',
    // Esports series-level handicap types (_match = series aggregate)
    'round_handicap_match',
    'kill_handicap_match',
    'tower_handicap_match',
    'drake_handicap_match',
    'nashor_handicap_match',
    'inhibitor_handicap_match',
    'barrack_handicap_match',
    // Esports series-level totals
    'round_over_under_match',
    // Esports series-level "most" types
    'kill_most_2_way_match',
    'tower_most_2_way_match',
    'drake_most_2_way_match',
    'nashor_most_2_way_match',
    'inhibitor_most_2_way_match',
    'barrack_most_2_way_match',
    // Per-game CS2 types that appear in Series Lines tab (already contain game number)
    'round_handicap_game_1',
    'round_handicap_game_2',
    'round_handicap_game_3',
    'round_over_under_game_1',
    'round_over_under_game_2',
    'round_over_under_game_3',
    // Tennis set-specific types (should not get game_ prefix)
    'tennis_set_winner',
    'tennis_set_games_totals',
    // Soccer market types (sub-category slugs represent market categories, not games)
    'soccer_exact_score',
    'soccer_halftime_result',
    'both_teams_to_score',
    'both_teams_to_score_first_half',
    'soccer_team_totals',
    'soccer_first_half_team_totals',
    'first_half_totals',
    // Soccer-prefixed variants (future-proofing)
    'soccer_moneyline',
    'soccer_spreads',
    'soccer_totals',
    'soccer_both_teams_to_score',
]);

/** Series recurrences that map onto the short-window crypto price chart (5m/15m/4h/hourly/daily). */
const SHORT_SERIES_RECURRENCES = [
    PredictionRecurrence.FiveMinutes,
    PredictionRecurrence.FifteenMinutes,
    PredictionRecurrence.FourHours,
    PredictionRecurrence.Daily,
    PredictionRecurrence.Hour,
];

/** Long-period series recurrences (weekly/monthly/yearly). These also get the crypto price chart,
 *  reusing the daily variant — the longest window available — with the countdown hidden (FW-8147). */
const LONG_PERIOD_SERIES_RECURRENCES = ['weekly', 'monthly', 'yearly'];

export function formatPolymarketEvent(detail: PolymarketEvent): BetsEventDataForUI {
    const isSameImage = detail.markets?.every((market) => market.image === detail.image);

    const sportData = resolveSportData(detail);
    let markets: BetsMarketDataForUI[] = filterAndSortPolymarketMarkets(detail).map((market) => {
        const outcomeLabels = parseJson<string[]>(market.outcomes);
        const outcomeIds = getPolymarketOutcomeIds(market);
        const prices = parseJson<string[]>(market.outcomePrices);
        const isResolved = market.umaResolutionStatus === BetsMarketResolveStatus.Resolved;
        // The Buy buttons show each token's live order-book ask, not the mid price
        // (the Yes/No asks are independent and do NOT sum to $1). Gamma only exposes
        // bestBid/bestAsk for the first (Yes) token, so derive the No-token ask as
        // (1 - bestBid). Without this, unselected illiquid markets fell back to
        // outcomePrices and showed complementary mid prices (e.g. 50.5¢/49.5¢) instead of
        // the official site's independent asks (e.g. 99¢/99¢). Each side is derived
        // independently so a market missing only one of bestAsk/bestBid still shows the
        // other side's real ask.
        const yesNoBestAsks =
            (outcomeLabels?.length ?? 0) === 2
                ? [
                      !isNil(market.bestAsk) ? `${market.bestAsk}` : undefined,
                      !isNil(market.bestBid) ? `${1 - market.bestBid}` : undefined,
                  ]
                : undefined;
        const outcomes = (outcomeLabels || []).map((x, i) => ({
            id: outcomeIds[i] || '',
            label: x,
            price: prices?.[i] || '0',
            bestAsk: yesNoBestAsks?.[i],
        }));
        const statusList: BetsMarketResolveStatus[] = [];
        const statuses = parseJson<BetsMarketResolveStatus[]>(market.umaResolutionStatuses || '[]');
        if (statuses && Array.isArray(statuses)) {
            statusList.push(
                ...statuses.filter((s) =>
                    [
                        BetsMarketResolveStatus.Proposed,
                        BetsMarketResolveStatus.Disputed,
                        BetsMarketResolveStatus.Resolved,
                    ].includes(s),
                ),
            );
            if (isResolved) {
                if (!statusList.includes(BetsMarketResolveStatus.Disputed) && statuses.length > 0) {
                    statusList.splice(1, 0, BetsMarketResolveStatus.NoDisputed);
                }
                if (last(statusList) !== BetsMarketResolveStatus.Resolved) {
                    statusList.push(BetsMarketResolveStatus.Resolved);
                }
            }
            if (last(statusList) === BetsMarketResolveStatus.Disputed && !isResolved) {
                statusList.push(BetsMarketResolveStatus.Review);
            }
        }

        // For esports fun markets (dota2_*, lol_*, cs2_*), the Gamma API returns all games'
        // markets with the same sportsMarketType. Prefix the type with game_N_ for tab routing.
        // Prefer the locale-independent slug ("-gameN-"); fall back to the English question text,
        // since translated questions (zh "游戏1:…") break the English regex.
        const rawType = market.sportsMarketType?.toLowerCase() || '';
        let effectiveType = rawType;
        // Series types (child_moneyline, game_winner, …) must NOT be game-prefixed — they render
        // as one section in Series Lines (with a line switcher), not split across Game N tabs.
        const isSeriesType = SERIES_TYPES.has(rawType);
        if (rawType && !rawType.startsWith('game_') && !rawType.startsWith('map_') && !isSeriesType) {
            const gameNum =
                gameNumberFromSlug(market.slug) ?? market.question?.match(/^(?:Game|Map)\s*(\d+)\s*:/i)?.[1];
            if (gameNum) {
                effectiveType = `game_${gameNum}_${rawType}`;
            }
        }

        return {
            id: market.id,
            slug: market.slug,
            questionId: market.id,
            volume: market.volume,
            title: market.groupItemTitle || market.question,
            question: market.question,
            description: market.description,
            isResolved,
            resolvedOutcomeId:
                isResolved && outcomes?.length === 2
                    ? Number.parseFloat(outcomes[0].price) >= Number.parseFloat(outcomes[1].price)
                        ? outcomes[0].id
                        : outcomes[1].id
                    : undefined,
            isClosed: !!market.closed,
            createTime: new Date(market.startDate || market.createdAt).getTime(),
            image: isSameImage ? undefined : market.image,
            conditionId: market.conditionId,
            outcomes,
            statusList,
            bestAsk: market.bestAsk,
            bestBid: market.bestBid,
            groupItemThreshold: market.groupItemThreshold,
            groupItemTitle: market.groupItemTitle,
            sportsMarketType: effectiveType,
            line: market.line,
            closedTime: market.closedTime
                ? new Date(market.closedTime.replace(' ', 'T').replace(/\+\d+$/, '') + 'Z').getTime()
                : undefined,
            version: market.version,
        };
    });

    if (sportData?.isDraw && sportData.homeTeam && sportData.awayTeam) {
        markets = mergeThreeWayMarketsOfType(markets, sportData.homeTeam, sportData.awayTeam, 'moneyline');
    }

    const cryptoName = resolveCryptoFromPolymarketEvent(detail);
    const eventStartTime = first(detail.markets)?.eventStartTime;
    const hasShortSeries = detail.series?.some((s) => SHORT_SERIES_RECURRENCES.includes(s.recurrence));
    // gamma returns raw recurrences ('monthly', …) that aren't PredictionRecurrence members.
    const isLongPeriod =
        !hasShortSeries && detail.series?.some((s) => LONG_PERIOD_SERIES_RECURRENCES.includes(s.recurrence));

    return {
        id: detail.id,
        slug: detail.slug,
        title: detail.title,
        image: detail.image,
        status: detail.active ? 'active' : 'ended',
        platform: PredictionPlatform.Polymarket,
        description: detail.description,
        isSingleEvent: detail.markets?.length === 1,
        tags: detail.tags,
        endTime: new Date(detail.endDate).getTime(),
        volume: detail.volume,
        markets: sortMarkets(markets),
        startTime: eventStartTime || detail.startTime || detail.startDate,
        endDate: detail.endDate,
        closed: detail.closed,
        archived: detail.archived,
        cryptoData:
            cryptoName && (hasShortSeries || isLongPeriod)
                ? {
                      name: cryptoName,
                      recurrence: isLongPeriod
                          ? PredictionRecurrence.Daily
                          : (getPredictionRecurrenceFromPolymarketEvent(detail) ?? undefined),
                      priceToBeat: detail.eventMetadata?.priceToBeat,
                      finalPrice: detail.eventMetadata?.finalPrice,
                      isLongPeriod: isLongPeriod || undefined,
                  }
                : undefined,
        series: detail.series
            ?.filter((s) => s.active)
            ?.map((s) => ({
                id: s.id,
                slug: s.slug,
                originalRecurrence: s.recurrence,
                recurrence: fixRecurrence(s.recurrence, detail.startTime, detail.endDate),
            })),
        sportData,
        activityIframe: detail.activity_iframe,
    };
}

function formatSportGroupedMarketItem(
    item: PolymarketSportGroupedMarketItem,
    sportsMarketType?: string,
): BetsMarketDataForUI {
    // These fields may be JSON strings at runtime despite being typed as string[]
    const rawOutcomeLabels = Array.isArray(item.outcomes) ? item.outcomes : parseJson<string[]>(item.outcomes) || [];
    const outcomeIds = getPolymarketOutcomeIds(item);
    const prices = Array.isArray(item.outcomePrices)
        ? item.outcomePrices
        : parseJson<string[]>(item.outcomePrices) || [];
    const isResolved = item.umaResolutionStatus === BetsMarketResolveStatus.Resolved;
    // Soccer player props return "Yes"/"No" from the sport detail API,
    // but should display as Over/Under to match Polymarket's UI.
    // Map to bare "Over"/"Under" — SportBuyButtons.getOutcomeMeta appends the line value.
    const isSoccerPlayerProp = sportsMarketType?.startsWith('soccer_player_');
    const outcomeLabels = isSoccerPlayerProp
        ? rawOutcomeLabels.map((label) => {
              if (label === 'Yes') return 'Over';
              if (label === 'No') return 'Under';
              return label;
          })
        : rawOutcomeLabels;
    const outcomes = outcomeLabels.map((label, i) => ({
        id: outcomeIds[i] || '',
        label,
        price: prices[i] || '0',
    }));

    return {
        id: item.id || '',
        slug: item.slug,
        questionId: item.id || '',
        volume: `${item.volumeClob ?? 0}`,
        title: item.groupItemTitle || '',
        isResolved,
        resolvedOutcomeId:
            isResolved && outcomes.length === 2
                ? Number.parseFloat(outcomes[0].price) >= Number.parseFloat(outcomes[1].price)
                    ? outcomes[0].id
                    : outcomes[1].id
                : undefined,
        isClosed: isResolved,
        createTime: 0,
        conditionId: item.conditionId || '',
        outcomes,
        sportsMarketType,
        line: item.line,
        groupItemTitle: item.groupItemTitle || undefined,
        groupItemThreshold:
            item.groupItemThreshold !== null && item.groupItemThreshold !== undefined
                ? `${item.groupItemThreshold}`
                : undefined,
    };
}

/**
 * Detect the actual soccer player prop stat type from groupItemTitle or slug.
 * The backend returns all player props (goals, shots, assists) under soccer_player_goals,
 * but the actual stat type can be inferred from the title or slug.
 * Returns null if the market is genuinely a goals prop (keep original type).
 */
function resolveSoccerPlayerPropType(item: PolymarketSportGroupedMarketItem): string | null {
    // The backend sometimes lumps every player prop under soccer_player_goals; the slug is the
    // locale-independent signal (the prop is a distinct segment after the event slug, e.g.
    // "...-goals-...", "...-shots-on-target-...", "...-assists-..."). Multi-word props are
    // checked first because their slugs contain the shorter ones: "-shots-on-target-" contains
    // "-shots-", and "-goals-plus-assists-" contains "-assists-".
    const slug = (item.slug || '').toLowerCase();
    // Ignored prop types (filtered downstream) — detect first so they aren't misrendered.
    if (slug.includes('-shots-on-target-')) return 'soccer_player_shots_on_target';
    if (slug.includes('-goals-plus-assists-')) return 'soccer_player_goals_plus_assists';
    if (slug.includes('-saves-')) return 'soccer_player_goalkeeper_saves';
    // Rendered prop types.
    if (slug.includes('-shots-')) return 'soccer_player_shots';
    if (slug.includes('-assists-')) return 'soccer_player_assists';
    // goals (and anything unrecognized) keep the original type.
    return null;
}

/**
 * Soccer-specific merge: the sport detail API's groupedMarkets are the authoritative
 * source. Keep only the moneyline from the Gamma-formatted event (already 3-way merged),
 * and replace all other markets with the groupedMarkets items.
 */
function mergeSoccerGroupedMarkets(event: BetsEventDataForUI, sportDetail: PolymarketSportDetail): BetsEventDataForUI {
    // Keep the already-merged 3-way moneyline from Gamma
    const moneylineMarkets = event.markets.filter((m) => m.sportsMarketType?.toLowerCase() === 'moneyline');

    // Flatten all non-moneyline grouped markets, using each group's sportsMarketType
    let groupedMarkets: BetsMarketDataForUI[] = [];
    for (const group of sportDetail.groupedMarkets || []) {
        const rawType = group.sportsMarketType;
        if (!rawType) continue;
        const marketType = rawType.toLowerCase();
        if (marketType === 'moneyline') continue;

        for (const item of group.markets || []) {
            let effectiveType = marketType;
            if (marketType === 'soccer_player_goals') {
                const detectedType = resolveSoccerPlayerPropType(item);
                if (detectedType) effectiveType = detectedType;
            }
            groupedMarkets.push(formatSportGroupedMarketItem(item, effectiveType));
        }
    }

    // Merge 3-way markets (halftime/2nd-half results come as separate binary markets)
    const homeTeam = event.sportData?.homeTeam;
    const awayTeam = event.sportData?.awayTeam;
    if (homeTeam && awayTeam) {
        for (const type of ['soccer_halftime_result', 'soccer_second_half_result', 'soccer_first_to_score']) {
            groupedMarkets = mergeThreeWayMarketsOfType(groupedMarkets, homeTeam, awayTeam, type);
        }
    }

    return {
        ...event,
        markets: sortMarkets([...moneylineMarkets, ...groupedMarkets]),
    };
}

export function mergeSportGroupedMarkets(
    event: BetsEventDataForUI,
    sportDetail: PolymarketSportDetail,
): BetsEventDataForUI {
    // Soccer: sport detail API returns different IDs than Gamma API,
    // so the esports merge logic would duplicate markets. Use soccer-specific path.
    const isSoccerEvent = (sportDetail.groupedMarkets || []).some((g) =>
        g.sportsMarketType?.toLowerCase().startsWith('soccer_'),
    );
    if (isSoccerEvent) {
        return mergeSoccerGroupedMarkets(event, sportDetail);
    }

    // Build slug -> game number from eventSlugs (index 0 = series, 1+ = games)
    const slugToGameNumber = new Map<string, number>();
    if (sportDetail.eventSlugs) {
        for (let i = 1; i < sportDetail.eventSlugs.length; i += 1) {
            slugToGameNumber.set(sportDetail.eventSlugs[i], i);
        }
    }

    // SERIES_TYPES is declared at module scope (shared with formatPolymarketEvent).

    // Helper: compute game-prefixed type for a market item
    function getGamePrefixedType(type: string, eventSlug?: string): string {
        if (SERIES_TYPES.has(type) || /^game_\d+_/.test(type) || /^map_\d+_/.test(type)) {
            return type;
        }
        const gameNumber = eventSlug ? slugToGameNumber.get(eventSlug) : undefined;
        return gameNumber ? `game_${gameNumber}_${type}` : type;
    }

    // Phase 1: Build a map of market ID -> game-prefixed type from sport detail data.
    // This is needed because existing event markets (from Gamma API) don't have game context.
    const idToGameType = new Map<string, string>();
    // Also track line overrides: child_moneyline markets need game number as line for the switcher.
    const idToGameLine = new Map<string, number>();

    // Helper: resolve game-prefixed type. eventSlug is the primary mechanism, but the sport-detail
    // API only returns the series slug (so slugToGameNumber is usually empty); fall back to the
    // locale-independent market slug before the English groupItemTitle regex, since translated
    // titles (zh "游戏4一血？") break that regex.
    function resolveGameType(type: string, item: PolymarketSportGroupedMarketItem): string {
        // Series-level types keep their original type (no game prefix)
        if (SERIES_TYPES.has(type)) return type;
        // Try eventSlug first (the primary mechanism)
        const prefixed = getGamePrefixedType(type, item.eventSlug);
        if (prefixed !== type) return prefixed;
        const slugNum = gameNumberFromSlug(item.slug);
        if (slugNum) return `game_${slugNum}_${type}`;
        // Fall back to the English title (groupItemTitleEn); the translated title breaks the regex.
        const titleEn = item.groupItemTitleEn || item.groupItemTitle;
        if (titleEn) {
            const gameNum = titleEn.match(/(?:Game|Map)[ #]?(\d+)/i)?.[1];
            if (gameNum) return `game_${gameNum}_${type}`;
        }
        return type;
    }

    for (const group of sportDetail.groupedMarkets || []) {
        const rawType = group.sportsMarketType;
        if (!rawType || rawType.toLowerCase() === 'moneyline') continue;
        const marketType = rawType.toLowerCase();

        for (const item of group.markets || []) {
            if (!item.id) continue;
            const prefixed = resolveGameType(marketType, item);
            if (prefixed !== marketType) {
                idToGameType.set(item.id, prefixed);
            }
            // child_moneyline: derive the game number so the line switcher shows "1"/"2", not "0".
            // Slug first; fall back to the English title (groupItemTitleEn) — the translated
            // groupItemTitle breaks the "Game N" regex.
            if (marketType === 'child_moneyline') {
                const titleEn = item.groupItemTitleEn || item.groupItemTitle;
                const gameNum = gameNumberFromSlug(item.slug) ?? titleEn?.match(/(?:Game|Map)[ #]?(\d+)/i)?.[1];
                if (gameNum) {
                    idToGameLine.set(item.id, Number(gameNum));
                }
            }
        }
    }

    // Phase 2: Update existing markets with game-prefixed types and line overrides
    let hasUpdates = false;
    const updatedMarkets = event.markets.map((m) => {
        const gameType = m.id ? idToGameType.get(m.id) : undefined;
        const gameLine = m.id ? idToGameLine.get(m.id) : undefined;
        if (gameType || gameLine !== undefined) {
            hasUpdates = true;
            return {
                ...m,
                ...(gameType ? { sportsMarketType: gameType } : {}),
                ...(gameLine !== undefined ? { line: gameLine } : {}),
            };
        }
        return m;
    });

    // Phase 3: Add new markets from sport detail that don't exist in the event yet
    const existingIds = new Set(event.markets.map((m) => m.id));
    const additionalMarkets: BetsMarketDataForUI[] = [];

    for (const group of sportDetail.groupedMarkets || []) {
        const rawType = group.sportsMarketType;
        if (!rawType || rawType.toLowerCase() === 'moneyline') continue;
        const marketType = rawType.toLowerCase();

        for (const item of group.markets || []) {
            if (!item.id || existingIds.has(item.id)) continue;

            const effectiveType = resolveGameType(marketType, item);
            additionalMarkets.push(formatSportGroupedMarketItem(item, effectiveType));
            existingIds.add(item.id);
        }
    }

    if (!hasUpdates && !additionalMarkets.length) return event;

    return {
        ...event,
        markets: sortMarkets([...updatedMarkets, ...additionalMarkets]),
    };
}

function formatOpinionMarket(market: OpinionMarketDetail): BetsMarketDataForUI {
    const isResolved = market.status === 4;

    return {
        id: `${market.topicId}`,
        questionId: market.questionId,
        conditionId: market.conditionId,
        title: market.title,
        image: market.thumbnailUrl,
        volume: market.volume,
        isResolved,
        isClosed: false,
        resolvedOutcomeId:
            isResolved && market.resultPos
                ? market.resultPos === market.yesPos
                    ? 'yes'
                    : market.resultPos === market.noPos
                      ? 'no'
                      : undefined
                : undefined,
        createTime: market.createTime * 1000,
        outcomes: [
            { id: 'yes', label: market.yesLabel || 'YES', price: market.yesMarketPrice || '0' },
            { id: 'no', label: market.noLabel || 'NO', price: market.noMarketPrice || '0' },
        ],
    };
}

export function formatOpinionEvent(detail: OpinionMarketDetail): BetsEventDataForUI {
    const markets = (detail.childList || []).map(formatOpinionMarket);

    return {
        id: detail.questionId,
        title: detail.title,
        image: detail.thumbnailUrl,
        status: 'active',
        description: detail.rules,
        platform: PredictionPlatform.Opinion,
        endTime: detail.cutoffTime * 1000,
        volume: detail.volume,
        isSingleEvent: markets.length === 0,
        markets: markets.length ? sortMarkets(markets) : [formatOpinionMarket(detail)],
    };
}
