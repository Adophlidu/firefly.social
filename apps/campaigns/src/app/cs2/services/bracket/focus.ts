import type {
    BracketData,
    BracketMatch,
    BracketMatchStatus,
    PlayoffRound,
    SwissColumn,
} from '#/app/cs2/services/bracket/types.js';

export type FocusStage = 'stage1' | 'stage2' | 'stage3' | 'playoffs';

const SWISS_STAGES = ['stage1', 'stage2', 'stage3'] as const;

/**
 * Placeholder TBD slots fill every unplayed Swiss cell, including future rounds.
 * Only real statuses (live, upcoming, finished) say where the tournament is.
 */
function progressOf(matches: BracketMatch[]): BracketMatchStatus | 'idle' {
    if (matches.some((match) => match.status === 'live')) return 'live';
    if (matches.some((match) => match.status === 'upcoming')) return 'upcoming';
    if (matches.some((match) => match.status === 'finished')) return 'finished';
    return 'idle';
}

function poolMatches(column: SwissColumn): BracketMatch[] {
    return column.blocks.flatMap((block) => (block.kind === 'pool' ? block.matches : []));
}

/** Column to put in view: a live round, else the next scheduled one, else the latest played. */
function focusColumn(columns: BracketMatch[][]): number {
    let upcoming = -1;
    let lastFinished = -1;
    for (let index = 0; index < columns.length; index += 1) {
        for (const match of columns[index]) {
            if (match.status === 'live') return index;
            if (match.status === 'upcoming' && upcoming === -1) upcoming = index;
            if (match.status === 'finished') lastFinished = index;
        }
    }

    if (upcoming !== -1) return upcoming;
    if (lastFinished !== -1) return lastFinished;
    return 0;
}

/** Round column (0 = Round 1) for one Swiss stage. */
export function resolveSwissFocusColumn(columns: SwissColumn[]): number {
    return focusColumn(columns.map(poolMatches));
}

const PLAYOFF_COLUMNS: Array<Array<PlayoffRound['key']>> = [['quarterfinals'], ['semifinals'], ['final', 'thirdPlace']];

function playoffColumnMatches(rounds: PlayoffRound[], keys: Array<PlayoffRound['key']>): BracketMatch[] {
    return keys.flatMap((key) => rounds.find((round) => round.key === key)?.matches ?? []);
}

/** 0 quarterfinals, 1 semifinals, 2 grand final, 3 champions once the final is over. */
export function resolvePlayoffFocusColumn(rounds: PlayoffRound[]): number {
    const columns = PLAYOFF_COLUMNS.map((keys) => playoffColumnMatches(rounds, keys));
    const focus = focusColumn(columns);
    const final = rounds.find((round) => round.key === 'final')?.matches[0];
    const stillToPlay = columns.some((matches) =>
        matches.some((match) => match.status === 'live' || match.status === 'upcoming'),
    );
    if (!stillToPlay && final?.status === 'finished') return PLAYOFF_COLUMNS.length;
    return focus;
}

/** Stage tab to open. Live beats scheduled, scheduled beats the latest stage that has results. */
export function resolveFocusStage(data: BracketData): FocusStage {
    const swiss = SWISS_STAGES.map((id) => ({
        id,
        progress: progressOf(data[id].columns.flatMap(poolMatches)),
    }));
    const playoffs = progressOf(data.playoffs.flatMap((round) => round.matches));

    const live = swiss.find((stage) => stage.progress === 'live');
    if (live) return live.id;
    if (playoffs === 'live') return 'playoffs';

    const upcoming = swiss.find((stage) => stage.progress === 'upcoming');
    if (upcoming) return upcoming.id;
    if (playoffs === 'upcoming') return 'playoffs';

    if (playoffs === 'finished') return 'playoffs';
    const played = [...swiss].reverse().find((stage) => stage.progress === 'finished');
    return played?.id ?? 'stage1';
}
