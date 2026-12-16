export interface BracketTeam {
    id: number | null;
    /** Short label shown on the card (acronym when PandaScore has one). */
    name: string;
    logo: string | null;
    score: number | null;
    winner: boolean;
}

export type BracketMatchStatus = 'tbd' | 'upcoming' | 'live' | 'finished';

export interface BracketMatch {
    id: string;
    status: BracketMatchStatus;
    bestOf: number;
    beginAt: string | null;
    teams: [BracketTeam, BracketTeam];
    /** Polymarket event slug; null keeps the card non-clickable. */
    slug: string | null;
}

/** Matches played between teams on the same W-L record, e.g. `1-0`. */
export interface SwissPool {
    kind: 'pool';
    record: string;
    bestOf: number;
    matches: BracketMatch[];
}

/** Teams that reached three wins (qualified) or three losses (eliminated) on a record. */
export interface SwissOutcome {
    kind: 'qualified' | 'eliminated';
    record: string;
    /** Slot count; filled from the front, the rest render as placeholders. */
    size: number;
    teams: BracketTeam[];
}

export type SwissBlock = SwissPool | SwissOutcome;

/** One column: Round 1 to Round 5, then Final. */
export interface SwissColumn {
    blocks: SwissBlock[];
}

export interface SwissStage {
    columns: SwissColumn[];
}

export interface PlayoffRound {
    key: 'quarterfinals' | 'semifinals' | 'thirdPlace' | 'final';
    matches: BracketMatch[];
}

export interface BracketData {
    stage1: SwissStage;
    stage2: SwissStage;
    stage3: SwissStage;
    playoffs: PlayoffRound[];
    /** False when PandaScore was unavailable and the data is an all-TBD skeleton. */
    live: boolean;
}
