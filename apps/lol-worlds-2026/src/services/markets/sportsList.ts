/**
 * LoL Worlds match list from the Polymarket gamma API, proxied by the Firefly
 * backend: GET /v2/polymarket/gamma/events keyed by the Worlds campaign tag.
 * The sports/list league query can't be used here — Polymarket hasn't set
 * leagueId on the Worlds events, so they never enter the sports pipeline
 * (FW-8311). Gamma events carry prop markets too; the moneyline market
 * provides team names, prices, colors and clob token ids.
 */
import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import type { LolMatch, LolMatchBucket } from '#/services/markets/types.js';

/** Polymarket tag for the LoL Worlds 2026 campaign. */
const LOL_WORLDS_TAG_ID = '106330';
/** Polymarket series for League of Legends esports. */
const LOL_SERIES_ID = '10311';

interface RawTeam {
    name?: string;
    /** Polymarket's own team code, e.g. "gen" / "ig1" — the bet detail page's label. */
    abbreviation?: string;
    color?: string;
}

interface RawMarket {
    id?: string;
    question?: string;
    slug?: string;
    outcomes?: string | string[];
    outcomePrices?: string | string[];
    clobTokenIds?: string | string[];
    volumeClob?: number;
    closed?: boolean;
    active?: boolean;
    sportsMarketType?: string;
    /** Team metadata; index-aligned with outcomes (teams[0] = home). */
    teams?: RawTeam[] | null;
}

interface RawGammaEvent {
    id: string;
    slug: string;
    title?: string;
    startDate?: string;
    /** Real match time; gamma's startDate is the event's creation time. */
    startTime?: string;
    endDate?: string;
    volume?: number;
    closed?: boolean;
    archived?: boolean;
    active?: boolean;
    /** Set on series child events; only top-level events are matches. */
    parentEventId?: string | null;
    /** Event-level team metadata; the moneyline's own teams take precedence. */
    teams?: RawTeam[] | null;
    markets?: RawMarket[] | null;
}

interface GammaEventsResp {
    events: RawGammaEvent[];
}

/** Gamma passes arrays through as JSON strings. */
function parseStringArray(value: string | string[] | undefined | null): string[] {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed.map(String) : [];
        } catch {
            return [];
        }
    }
    return [];
}

function parsePrice(value: string | undefined): number | null {
    if (value === undefined) return null;
    const price = Number.parseFloat(value);
    return Number.isFinite(price) && price >= 0 ? price : null;
}

function teamInitial(name: string): string {
    const letter = name.replace(/[^\p{L}\p{N}]/gu, '').charAt(0);
    return (letter || '?').toUpperCase();
}

function normalizeTeam(name: string, assetId: string | null, price: number | null, team: RawTeam | undefined) {
    return {
        name,
        code: team?.abbreviation || undefined,
        initial: teamInitial(name),
        assetId,
        price,
        color: team?.color ?? null,
    };
}

/** Picks the explicit moneyline market — the event filter guarantees one exists. */
function pickMoneylineMarket(event: RawGammaEvent): RawMarket | null {
    const moneylines = (event.markets ?? []).filter((market) => market.sportsMarketType === 'moneyline');
    return moneylines.find((market) => !market.closed) ?? moneylines[0] ?? null;
}

/** Gamma has no game_status; a match is in play between its start and end times. */
function isInPlay(startIso: string | null | undefined, endIso: string | null | undefined): boolean {
    if (!startIso || !endIso) return false;
    const now = Date.now();
    const start = Date.parse(startIso);
    const end = Date.parse(endIso);
    return Number.isFinite(start) && Number.isFinite(end) && start <= now && now < end;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function bucketForStart(startIso: string | null, isLive: boolean): LolMatchBucket {
    if (isLive) return 'live';
    if (!startIso) return 'later';
    const start = new Date(startIso);
    const now = new Date();
    const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (startDay === today) return 'today';
    if (startDay === today + DAY_MS) return 'tomorrow';
    return 'later';
}

function normalizeMatch(event: RawGammaEvent): LolMatch | null {
    if (!event.slug || event.closed || event.archived || event.parentEventId) return null;

    const market = pickMoneylineMarket(event);
    const outcomes = parseStringArray(market?.outcomes);
    const tokenIds = parseStringArray(market?.clobTokenIds);
    const prices = parseStringArray(market?.outcomePrices);
    // Drops prop-only events (first blood, total dragons, …).
    if (!market || outcomes.length < 2) return null;

    const homePrice = parsePrice(prices[0]);
    const awayPrice = parsePrice(prices[1]);
    // Same fallback order as the bet detail page (resolveSportData).
    const teams = market.teams ?? event.teams ?? [];

    const startDate = event.startTime ?? event.startDate ?? null;
    const isLive = isInPlay(event.startTime ?? event.startDate, event.endDate);

    return {
        id: event.id,
        slug: event.slug,
        bucket: bucketForStart(startDate, isLive),
        startDate,
        volume: event.volume ?? market.volumeClob ?? 0,
        home: normalizeTeam(outcomes[0], tokenIds[0] ?? null, homePrice, teams[0]),
        away: normalizeTeam(outcomes[1], tokenIds[1] ?? null, awayPrice, teams[1]),
        // Gamma carries no in-play period data yet.
        period: null,
        isLive,
    };
}

/**
 * Fetches the LoL Worlds match list. Never throws — an empty result (network
 * failure / no fixtures today) renders the section's empty state.
 */
export async function fetchLolMatches(signal?: AbortSignal): Promise<LolMatch[]> {
    let events: RawGammaEvent[];
    try {
        const resp = await requestFireflyApi<GammaEventsResp>('/v2/polymarket/gamma/events', {
            auth: false,
            query: {
                limit: 100,
                order: 'startTime',
                ascending: true,
                series_id: LOL_SERIES_ID,
                tag_id: LOL_WORLDS_TAG_ID,
                closed: false,
            },
            signal,
        });
        events = resp.events ?? [];
    } catch {
        return [];
    }

    // Already startTime-ascending from the API; ActiveMarkets re-sorts live-first.
    const matches: LolMatch[] = [];
    for (const event of events) {
        const match = normalizeMatch(event);
        if (match) matches.push(match);
    }

    return matches;
}
