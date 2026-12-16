import type {
    BracketMatch,
    BracketTeam,
    SwissBlock,
    SwissColumn,
    SwissOutcome,
    SwissPool,
    SwissStage,
} from '#/app/cs2/services/bracket/types.js';

/**
 * A 16-team, best-to-three Swiss stage laid out as six columns (Round 1–5,
 * Final). Each entry is a W-L record and how many teams land on it: a pool of
 * matches while the record is open, or the teams that qualified (3 wins) or
 * were eliminated (3 losses) on it.
 */
const SWISS_LAYOUT: Array<Array<[wins: number, losses: number, teams: number]>> = [
    [[0, 0, 16]],
    [
        [1, 0, 8],
        [0, 1, 8],
    ],
    [
        [2, 0, 4],
        [1, 1, 8],
        [0, 2, 4],
    ],
    [
        [3, 0, 2],
        [2, 1, 6],
        [1, 2, 6],
        [0, 3, 2],
    ],
    [
        [3, 1, 3],
        [2, 2, 6],
        [1, 3, 3],
    ],
    [
        [3, 2, 3],
        [2, 3, 3],
    ],
];

const WINS_TO_QUALIFY = 3;

/** Elimination and advancement matches are BO3, the rest BO1. */
function defaultBestOf(wins: number, losses: number): number {
    return wins === WINS_TO_QUALIFY - 1 || losses === WINS_TO_QUALIFY - 1 ? 3 : 1;
}

const TBD_TEAM: BracketTeam = { id: null, name: 'TBD', logo: null, score: null, winner: false };

export function tbdMatch(id: string, bestOf: number): BracketMatch {
    return { id, status: 'tbd', bestOf, beginAt: null, teams: [TBD_TEAM, TBD_TEAM], slug: null };
}

function recordKey(wins: number, losses: number) {
    return `${wins}-${losses}`;
}

function byBeginAt(a: BracketMatch, b: BracketMatch) {
    return (a.beginAt ?? '').localeCompare(b.beginAt ?? '');
}

/**
 * Places a stage's matches into the Swiss layout. A match's record is its
 * teams' record before it, replayed from the finished matches in start order;
 * PandaScore has no round field, so this is the only reliable signal.
 */
export function buildSwissStage(matches: BracketMatch[]): SwissStage {
    const records = new Map<number, { wins: number; losses: number }>();
    const teamsById = new Map<number, BracketTeam>();
    const pools = new Map<string, BracketMatch[]>();

    for (const match of [...matches].sort(byBeginAt)) {
        const [a, b] = match.teams;
        if (a.id === null || b.id === null) continue;

        const record = records.get(a.id) ?? { wins: 0, losses: 0 };
        const key = recordKey(record.wins, record.losses);
        pools.set(key, [...(pools.get(key) ?? []), match]);

        if (match.status !== 'finished') continue;
        for (const team of match.teams) {
            if (team.id === null) continue;
            const current = records.get(team.id) ?? { wins: 0, losses: 0 };
            records.set(
                team.id,
                team.winner
                    ? { wins: current.wins + 1, losses: current.losses }
                    : { wins: current.wins, losses: current.losses + 1 },
            );
            teamsById.set(team.id, { ...team, score: null, winner: false });
        }
    }

    const columns: SwissColumn[] = SWISS_LAYOUT.map((records_) => ({
        blocks: records_.map(([wins, losses, size]): SwissBlock => {
            const key = recordKey(wins, losses);

            if (wins === WINS_TO_QUALIFY || losses === WINS_TO_QUALIFY) {
                const teams = [...records.entries()]
                    .filter(([, record]) => record.wins === wins && record.losses === losses)
                    .map(([id]) => teamsById.get(id))
                    .filter((team): team is BracketTeam => !!team);
                const outcome: SwissOutcome = {
                    kind: wins === WINS_TO_QUALIFY ? 'qualified' : 'eliminated',
                    record: key,
                    size,
                    teams,
                };
                return outcome;
            }

            const bestOf = defaultBestOf(wins, losses);
            const found = pools.get(key) ?? [];
            const slots = Math.max(size / 2, found.length);
            const pool: SwissPool = {
                kind: 'pool',
                record: key,
                bestOf: found[0]?.bestOf ?? bestOf,
                matches: Array.from({ length: slots }, (_, i) => found[i] ?? tbdMatch(`${key}-${i}`, bestOf)),
            };
            return pool;
        }),
    }));

    return { columns };
}
