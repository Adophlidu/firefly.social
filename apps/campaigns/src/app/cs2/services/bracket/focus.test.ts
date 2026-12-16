import { describe, expect, test } from 'vitest';

import {
    resolveFocusStage,
    resolvePlayoffFocusColumn,
    resolveSwissFocusColumn,
} from '#/app/cs2/services/bracket/focus.js';
import type {
    BracketData,
    BracketMatch,
    BracketMatchStatus,
    PlayoffRound,
    SwissColumn,
    SwissPool,
} from '#/app/cs2/services/bracket/types.js';

function match(status: BracketMatchStatus, id: string): BracketMatch {
    return {
        id,
        status,
        bestOf: 1,
        beginAt: null,
        teams: [
            { id: null, name: 'TBD', logo: null, score: null, winner: false },
            { id: null, name: 'TBD', logo: null, score: null, winner: false },
        ],
        slug: null,
    };
}

function pool(record: string, statuses: BracketMatchStatus[]): SwissPool {
    return {
        kind: 'pool',
        record,
        bestOf: 1,
        matches: statuses.map((status, index) => match(status, `${record}-${index}`)),
    };
}

function column(record: string, statuses: BracketMatchStatus[]): SwissColumn {
    return { blocks: [pool(record, statuses)] };
}

function stage(statuses: BracketMatchStatus[]): SwissColumn[] {
    return [column('0-0', statuses)];
}

function data(partial: Partial<BracketData> = {}): BracketData {
    return {
        stage1: { columns: stage(['tbd']) },
        stage2: { columns: stage(['tbd']) },
        stage3: { columns: stage(['tbd']) },
        playoffs: [],
        live: true,
        ...partial,
    };
}

describe('resolveSwissFocusColumn', () => {
    test('opens the round that has a live match', () => {
        const columns = [
            column('0-0', ['finished', 'finished']),
            column('1-0', ['finished']),
            column('2-0', ['finished', 'live']),
            column('3-0', ['tbd']),
        ];
        expect(resolveSwissFocusColumn(columns)).toBe(2);
    });

    test('opens the next scheduled round once nothing is live', () => {
        const columns = [column('0-0', ['finished']), column('1-0', ['upcoming', 'tbd']), column('2-0', ['tbd'])];
        expect(resolveSwissFocusColumn(columns)).toBe(1);
    });

    test('stays on the latest played round when later rounds are still empty slots', () => {
        const columns = [column('0-0', ['finished']), column('1-0', ['finished']), column('2-0', ['tbd'])];
        expect(resolveSwissFocusColumn(columns)).toBe(1);
    });

    test('starts at round 1 before any match is known', () => {
        expect(resolveSwissFocusColumn([column('0-0', ['tbd']), column('1-0', ['tbd'])])).toBe(0);
    });
});

describe('resolvePlayoffFocusColumn', () => {
    function rounds(statuses: Partial<Record<PlayoffRound['key'], BracketMatchStatus[]>>): PlayoffRound[] {
        return (['quarterfinals', 'semifinals', 'thirdPlace', 'final'] as const).map((key) => ({
            key,
            matches: (statuses[key] ?? ['tbd']).map((status, index) => match(status, `${key}-${index}`)),
        }));
    }

    test('opens the semifinals while they are live', () => {
        expect(resolvePlayoffFocusColumn(rounds({ quarterfinals: ['finished'], semifinals: ['live'] }))).toBe(1);
    });

    test('opens the champions column once the final is over', () => {
        expect(
            resolvePlayoffFocusColumn(
                rounds({
                    quarterfinals: ['finished'],
                    semifinals: ['finished'],
                    thirdPlace: ['finished'],
                    final: ['finished'],
                }),
            ),
        ).toBe(3);
    });
});

describe('resolveFocusStage', () => {
    test('stays on the swiss stage that has a live match', () => {
        expect(resolveFocusStage(data({ stage1: { columns: stage(['finished', 'live']) } }))).toBe('stage1');
    });

    test('moves to the next stage once it has a scheduled match', () => {
        expect(
            resolveFocusStage(
                data({
                    stage1: { columns: stage(['finished']) },
                    stage2: { columns: stage(['upcoming']) },
                }),
            ),
        ).toBe('stage2');
    });

    test('keeps the latest stage that has results while the next one is empty', () => {
        expect(resolveFocusStage(data({ stage1: { columns: stage(['finished']) } }))).toBe('stage1');
    });

    test('opens playoffs once a playoff match is live', () => {
        const bracket = data({
            stage1: { columns: stage(['finished']) },
            stage2: { columns: stage(['finished']) },
            stage3: { columns: stage(['finished']) },
            playoffs: [{ key: 'quarterfinals', matches: [match('live', 'qf')] }],
        });
        expect(resolveFocusStage(bracket)).toBe('playoffs');
    });
});
