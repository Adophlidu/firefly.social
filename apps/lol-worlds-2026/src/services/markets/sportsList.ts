import { envs } from '@dimensiondev/envs/lol-worlds-2026';

/**
 * LoL match list from the Firefly backend — same source as the in-app LoL
 * category page: POST /v1/polymarket/sports/list with the league slug. The
 * response buckets events by start time (live / today / tomorrow /
 * afterTomorrow) and each event carries gamma markets; the moneyline market
 * provides team names, prices and clob token ids.
 */
import { delay } from '#/helpers/delay.js';
import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import type { LolMatch, LolMatchBucket } from '#/services/markets/types.js';

/**
 * Polymarket league tag for League of Legends esports. The web category tree
 * (`/v1/polymarket/slugs/list`) names the category `esports/lol` and the
 * sports pipeline keys off `lol` — the long-form `league-of-legends` slug
 * matches nothing.
 */
export const LOL_LEAGUE_TAG_SLUG = 'lol';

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
    /** Moneyline markets from the sports pipeline carry groupItemTitle too. */
    groupItemTitle?: string;
}

interface RawSportsEvent {
    id: string;
    slug: string;
    title?: string;
    startDate?: string;
    volume?: number;
    liquidity?: number;
    closed?: boolean;
    archived?: boolean;
    active?: boolean;
    markets?: RawMarket[] | null;
    /** Sports-pipeline extras. */
    game_status?: string | number;
    period?: string;
    period_show?: string;
    elapsed?: string;
    homeTeamName?: string;
}

interface SportsListResp {
    timezone: string;
    live: RawSportsEvent[];
    today: RawSportsEvent[];
    tomorrow: RawSportsEvent[];
    afterTomorrow: RawSportsEvent[];
    closed: RawSportsEvent[];
}

/** Gamma passes arrays through as JSON strings; the sports pipeline uses real arrays. */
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

function normalizeTeam(name: string, assetId: string | null, price: number | null) {
    return { name, initial: teamInitial(name), assetId, price };
}

/** Picks the moneyline market: explicit sportsMarketType, else the first 2-outcome market. */
function pickMoneylineMarket(event: RawSportsEvent): RawMarket | null {
    const markets = event.markets ?? [];
    const open = markets.filter((market) => !market.closed);
    const pool = open.length ? open : markets;
    return (
        pool.find((market) => market.sportsMarketType === 'moneyline') ??
        pool.find(
            (market) =>
                parseStringArray(market.outcomes).length === 2 && parseStringArray(market.clobTokenIds).length === 2,
        ) ??
        null
    );
}

function normalizeMatch(event: RawSportsEvent, bucket: LolMatchBucket): LolMatch | null {
    if (!event.slug || event.closed || event.archived) return null;

    const market = pickMoneylineMarket(event);
    const outcomes = parseStringArray(market?.outcomes);
    const tokenIds = parseStringArray(market?.clobTokenIds);
    const prices = parseStringArray(market?.outcomePrices);
    if (outcomes.length < 2) return null;

    const homePrice = market ? parsePrice(prices[0]) : null;
    const awayPrice = market ? parsePrice(prices[1]) : null;

    const period =
        (typeof event.period_show === 'string' && event.period_show.trim()) ||
        (typeof event.period === 'string' && event.period.trim()) ||
        (typeof event.elapsed === 'string' && event.elapsed.trim()) ||
        null;

    return {
        id: event.id,
        slug: event.slug,
        bucket,
        startDate: event.startDate ?? null,
        volume: event.volume ?? market?.volumeClob ?? 0,
        home: normalizeTeam(outcomes[0], tokenIds[0] ?? null, homePrice),
        away: normalizeTeam(outcomes[1], tokenIds[1] ?? null, awayPrice),
        period,
        isLive: bucket === 'live',
    };
}

/**
 * Fetches the LoL Worlds match list. Never throws — an empty result (network
 * failure / no fixtures today) renders the section's empty state.
 */
export async function fetchLolMatches(signal?: AbortSignal): Promise<LolMatch[]> {
    if (MARKETS_MOCK_ENABLED) {
        await delay(250);
        return MOCK_MATCHES;
    }

    let resp: SportsListResp;
    try {
        resp = await requestFireflyApi<SportsListResp>('/v1/polymarket/sports/list', {
            method: 'POST',
            auth: false,
            body: {
                children_tag_slug: LOL_LEAGUE_TAG_SLUG,
                children_tag_slug_type: 'league',
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
            signal,
        });
    } catch {
        return [];
    }

    const buckets: Array<[RawSportsEvent[], LolMatchBucket]> = [
        [resp.live ?? [], 'live'],
        [resp.today ?? [], 'today'],
        [resp.tomorrow ?? [], 'tomorrow'],
        [resp.afterTomorrow ?? [], 'later'],
    ];

    const matches: LolMatch[] = [];
    for (const [events, bucket] of buckets) {
        for (const event of events) {
            const match = normalizeMatch(event, bucket);
            if (match) matches.push(match);
        }
    }

    return matches;
}

// ---------------------------------------------------------------------------
// Dev-only fixture — NEXT_PUBLIC_MARKETS_MOCK=1 (default off; set in .env.local
// when api-dev is unreachable, e.g. behind a Cloudflare challenge).
// ---------------------------------------------------------------------------

const MOCK_MATCHES: LolMatch[] = [
    {
        id: 'mock-1',
        slug: 'lol-worlds-2026-semifinal-1-gen-g-vs-t1',
        bucket: 'live',
        startDate: new Date(Date.now() - 26 * 60 * 1000).toISOString(),
        volume: 234_560_000,
        home: { name: 'Gen.G Esports', code: 'GEN', initial: 'G', assetId: null, price: 0.9 },
        away: { name: 'T1 Telecom', code: 'T1', initial: 'T', assetId: null, price: 0.12 },
        period: 'Q4',
        isLive: true,
    },
    {
        id: 'mock-2',
        slug: 'lol-worlds-2026-quarterfinal-blg-vs-hle',
        bucket: 'today',
        startDate: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
        volume: 122_340_000,
        home: { name: 'Bilibili Gaming', code: 'BLG', initial: 'B', assetId: null, price: 0.65 },
        away: { name: 'Hanwha Life', code: 'HLE', initial: 'H', assetId: null, price: 0.35 },
        period: null,
        isLive: false,
    },
    {
        id: 'mock-3',
        slug: 'lol-worlds-2026-quarterfinal-wbg-vs-tes',
        bucket: 'tomorrow',
        startDate: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(),
        volume: 89_120_000,
        home: { name: 'Weibo Gaming', code: 'WBG', initial: 'W', assetId: null, price: 0.42 },
        away: { name: 'Top Esports', code: 'TES', initial: 'T', assetId: null, price: 0.58 },
        period: null,
        isLive: false,
    },
];

export const MARKETS_MOCK_ENABLED = envs.external.NEXT_PUBLIC_MARKETS_MOCK === '1';
