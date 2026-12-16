import { unstable_cache } from 'next/cache.js';

import type { BracketTeam } from '#/app/cs2/services/bracket/types.js';

/**
 * Links bracket matches to Polymarket events. Polymarket has no tag for the
 * Major, so CS2 events (`tag_slug=counter-strike-2`, titled like
 * `Counter-Strike: G2 vs FURIA (BO3) - PGL Singapore Major Playoffs`) are
 * matched by team pair and start date. Unmatched cards stay non-clickable.
 */

const GAMMA_BASE_URL = 'https://gamma-api.polymarket.com';
const CS2_TAG_SLUG = 'counter-strike-2';
const WINDOW_START = '2026-11-20T00:00:00Z';
const WINDOW_END = '2026-12-20T00:00:00Z';
const MAJOR_TITLE = /major|singapore/i;
const PAGE_SIZE = 100;
const MAX_PAGES = 15;
const REVALIDATE_SECONDS = 60;

/** Names Polymarket uses interchangeably for one team during the Major, in normalized form. */
const TEAM_ALIASES = new Map([
    ['1win', 'theone'],
    ['betboom', 'bb'],
    ['parivision', 'pvision'],
]);

export interface GammaEvent {
    slug: string;
    title: string;
    markets?: Array<{ outcomes?: string | string[]; gameStartTime?: string }>;
}

/** Lowercase alphanumerics without filler words, so `Team Vitality` meets `Vitality`; aliases collapse to one name. */
export function normalizeTeamName(name: string): string {
    const normalized = name
        .toLowerCase()
        .replace(/\b(team|esports?|gaming|club)\b/g, '')
        .replace(/[^a-z0-9]/g, '');
    return TEAM_ALIASES.get(normalized) ?? normalized;
}

function sameTeam(team: Pick<BracketTeam, 'name'> & { fullName?: string }, outcome: string): boolean {
    const target = normalizeTeamName(outcome);
    if (!target) return false;
    return [team.name, team.fullName].some((name) => !!name && normalizeTeamName(name) === target);
}

function parseOutcomes(outcomes: string | string[] | undefined): string[] {
    if (Array.isArray(outcomes)) return outcomes;
    if (!outcomes) return [];
    try {
        const parsed: unknown = JSON.parse(outcomes);
        return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
        return [];
    }
}

/** The two teams of a match event, from its first two-outcome market. */
function eventTeams(event: GammaEvent): [string, string] | null {
    for (const market of event.markets ?? []) {
        const outcomes = parseOutcomes(market.outcomes);
        if (outcomes.length === 2 && !outcomes.includes('Yes')) return [outcomes[0], outcomes[1]];
    }
    return null;
}

function eventDate(event: GammaEvent): string | null {
    const start = event.markets?.find((market) => market.gameStartTime)?.gameStartTime;
    if (!start) return null;
    // Gamma writes `2026-12-10 08:00:00+00`, which Date cannot parse until the offset gets its minutes.
    const ms = Date.parse(start.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
    return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : null;
}

export type SlugTeam = Pick<BracketTeam, 'name'> & { fullName?: string };

/**
 * Picks the event for a match: same two teams, same UTC day when both sides
 * have a date, Major-titled events first.
 */
export function findEventSlug(
    events: GammaEvent[],
    teams: [SlugTeam, SlugTeam],
    beginAt: string | null,
): string | null {
    const day = beginAt ? beginAt.slice(0, 10) : null;
    const candidates = events.filter((event) => {
        const pair = eventTeams(event);
        if (!pair) return false;
        const forward = sameTeam(teams[0], pair[0]) && sameTeam(teams[1], pair[1]);
        const backward = sameTeam(teams[0], pair[1]) && sameTeam(teams[1], pair[0]);
        if (!forward && !backward) return false;
        const date = eventDate(event);
        return !day || !date || date === day;
    });
    candidates.sort((a, b) => Number(MAJOR_TITLE.test(b.title)) - Number(MAJOR_TITLE.test(a.title)));
    return candidates[0]?.slug ?? null;
}

/** Keeps only the fields the matcher reads; raw gamma pages are ~5 MB each, mostly market descriptions. */
function trimEvent(event: GammaEvent): GammaEvent {
    return {
        slug: event.slug,
        title: event.title,
        markets: event.markets?.map(({ outcomes, gameStartTime }) => ({ outcomes, gameStartTime })),
    };
}

async function fetchPages(baseUrl: string): Promise<GammaEvent[]> {
    const events: GammaEvent[] = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
        // Not fetch-cached (unstable_cache forces no-store): raw pages exceed the 2 MB limit.
        const response = await fetch(`${baseUrl}&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`);
        if (!response.ok) throw new Error(`gamma /events failed: ${response.status}`);
        const data: unknown = await response.json();
        if (!Array.isArray(data) || data.length === 0) break;
        events.push(...(data as GammaEvent[]).filter((event) => !!event?.slug).map(trimEvent));
        if (data.length < PAGE_SIZE) break;
    }
    return events;
}

const fetchPagesCached = unstable_cache(fetchPages, ['cs2-gamma-events'], { revalidate: REVALIDATE_SECONDS });

/** Open CS2 events plus those closed during the Major. Never throws. */
export async function fetchCs2GammaEvents(): Promise<GammaEvent[]> {
    const base = `${GAMMA_BASE_URL}/events?tag_slug=${CS2_TAG_SLUG}`;
    const [open, closed] = await Promise.all([
        fetchPagesCached(`${base}&closed=false`).catch(() => []),
        // Newest first, so hitting MAX_PAGES drops the oldest matches rather than the current round.
        fetchPagesCached(
            `${base}&closed=true&end_date_min=${WINDOW_START}&end_date_max=${WINDOW_END}&order=endDate&ascending=false`,
        ).catch(() => []),
    ]);
    const seen = new Set<string>();
    return [...open, ...closed].filter((event) => {
        if (seen.has(event.slug)) return false;
        seen.add(event.slug);
        return true;
    });
}
