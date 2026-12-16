import { envs } from '@dimensiondev/envs/campaigns';

import { buildPlayoffs, type NamedMatch } from '#/app/cs2/services/bracket/playoffs.js';
import {
    fetchCs2GammaEvents,
    findEventSlug,
    type GammaEvent,
    type SlugTeam,
} from '#/app/cs2/services/bracket/polymarketSlugs.js';
import { buildSwissStage } from '#/app/cs2/services/bracket/swiss.js';
import type { BracketData, BracketMatch, BracketMatchStatus, BracketTeam } from '#/app/cs2/services/bracket/types.js';

/**
 * PandaScore CS2 data for the PGL Major Singapore 2026 bracket. Free tier is
 * 1000 requests/hour; every call is ISR-cached for {@link REVALIDATE_SECONDS},
 * which keeps it to about eight upstream calls a minute.
 */

const PANDASCORE_BASE_URL = 'https://api.pandascore.co';
const REVALIDATE_SECONDS = 30;
const MAJOR_SERIE = /singapore/i;
const PAGE_SIZE = 100;
const MAX_PAGES = 3;

interface PandascoreOpponent {
    opponent: { id: number; name: string; acronym?: string | null; image_url?: string | null } | null;
}

interface PandascoreMatch {
    id: number;
    name: string;
    status: string;
    number_of_games: number | null;
    begin_at: string | null;
    scheduled_at?: string | null;
    winner_id: number | null;
    tournament_id: number;
    opponents?: PandascoreOpponent[];
    results?: Array<{ team_id: number | null; score: number | null }>;
}

interface PandascoreSerie {
    id: number;
    slug: string;
    full_name: string | null;
    league?: { name: string } | null;
    tournaments: Array<{ id: number; name: string }>;
}

type StageKey = 'stage1' | 'stage2' | 'stage3' | 'playoffs';

async function pandascore<T>(path: string): Promise<T> {
    const response = await fetch(`${PANDASCORE_BASE_URL}${path}`, {
        headers: { Authorization: `Bearer ${envs.internal.PANDASCORE_API_KEY}`, Accept: 'application/json' },
        next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) throw new Error(`PandaScore ${path} failed: ${response.status}`);
    return (await response.json()) as T;
}

async function findMajorSerie(): Promise<PandascoreSerie | null> {
    const pinned = envs.internal.PANDASCORE_CS2_SERIE_ID;
    if (pinned) {
        const series = await pandascore<PandascoreSerie[]>(`/csgo/series?filter[id]=${encodeURIComponent(pinned)}`);
        return series[0] ?? null;
    }
    const series = await pandascore<PandascoreSerie[]>('/csgo/series?filter[year]=2026&sort=-begin_at&per_page=100');
    return (
        series.find((serie) =>
            MAJOR_SERIE.test(`${serie.league?.name ?? ''} ${serie.full_name ?? ''} ${serie.slug}`),
        ) ?? null
    );
}

/** Stage of a tournament by name: `Stage 1`…`Stage 3`, `Playoffs`. */
function stageOfTournament(name: string): StageKey | null {
    if (/playoff|champions/i.test(name)) return 'playoffs';
    const stage = /stage\s*([123])/i.exec(name);
    return stage ? (`stage${stage[1]}` as StageKey) : null;
}

function mapStatus(match: PandascoreMatch, teams: BracketTeam[]): BracketMatchStatus {
    if (teams.some((team) => team.id === null)) return 'tbd';
    if (match.status === 'finished') return 'finished';
    if (match.status === 'running') return 'live';
    return 'upcoming';
}

interface MappedMatch extends NamedMatch {
    fullNames: [string | undefined, string | undefined];
}

function mapPandascoreMatch(match: PandascoreMatch): MappedMatch {
    const finished = match.status === 'finished';
    const slot = (index: 0 | 1): BracketTeam => {
        const opponent = match.opponents?.[index]?.opponent;
        if (!opponent) return { id: null, name: 'TBD', logo: null, score: null, winner: false };
        const score = match.results?.find((result) => result.team_id === opponent.id)?.score ?? null;
        return {
            id: opponent.id,
            name: opponent.acronym?.trim() || opponent.name,
            logo: opponent.image_url ?? null,
            score,
            winner: finished && match.winner_id === opponent.id,
        };
    };
    const teams: [BracketTeam, BracketTeam] = [slot(0), slot(1)];
    return {
        name: match.name,
        fullNames: [match.opponents?.[0]?.opponent?.name, match.opponents?.[1]?.opponent?.name],
        match: {
            id: String(match.id),
            status: mapStatus(match, teams),
            bestOf: match.number_of_games ?? 1,
            beginAt: match.begin_at ?? match.scheduled_at ?? null,
            teams,
            slug: null,
        },
    };
}

function withSlug(item: MappedMatch, events: GammaEvent[]): BracketMatch {
    const { match } = item;
    if (match.status === 'tbd') return match;
    const teams: [SlugTeam, SlugTeam] = [
        { name: match.teams[0].name, fullName: item.fullNames[0] },
        { name: match.teams[1].name, fullName: item.fullNames[1] },
    ];
    return { ...match, slug: findEventSlug(events, teams, match.beginAt) };
}

/** An all-TBD bracket, served while PandaScore is unconfigured or unavailable. */
export function emptyBracket(): BracketData {
    return {
        stage1: buildSwissStage([]),
        stage2: buildSwissStage([]),
        stage3: buildSwissStage([]),
        playoffs: buildPlayoffs([]),
        live: false,
    };
}

export async function resolveBracket(): Promise<BracketData> {
    if (!envs.internal.PANDASCORE_API_KEY) return emptyBracket();

    const serie = await findMajorSerie();
    if (!serie) return emptyBracket();

    const matches: PandascoreMatch[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
        const batch = await pandascore<PandascoreMatch[]>(
            `/csgo/matches?filter[serie_id]=${serie.id}&sort=begin_at&per_page=${PAGE_SIZE}&page=${page}`,
        );
        matches.push(...batch);
        if (batch.length < PAGE_SIZE) break;
    }

    const events = await fetchCs2GammaEvents();
    const stageById = new Map(
        serie.tournaments.map((tournament) => [tournament.id, stageOfTournament(tournament.name)]),
    );
    const byStage: Record<StageKey, MappedMatch[]> = { stage1: [], stage2: [], stage3: [], playoffs: [] };
    for (const match of matches) {
        const stage = stageById.get(match.tournament_id);
        if (stage) byStage[stage].push(mapPandascoreMatch(match));
    }

    const linked = (key: StageKey) => byStage[key].map((item) => ({ ...item, match: withSlug(item, events) }));

    return {
        stage1: buildSwissStage(linked('stage1').map((item) => item.match)),
        stage2: buildSwissStage(linked('stage2').map((item) => item.match)),
        stage3: buildSwissStage(linked('stage3').map((item) => item.match)),
        playoffs: buildPlayoffs(linked('playoffs')),
        live: true,
    };
}
