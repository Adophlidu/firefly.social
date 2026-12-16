import { describe, expect, test } from 'vitest';

import { buildSwissStage } from '#/app/cs2/services/bracket/swiss.js';
import type { BracketMatch, BracketTeam, SwissOutcome, SwissPool } from '#/app/cs2/services/bracket/types.js';

function team(id: number, winner = false): BracketTeam {
    return { id, name: `T${id}`, logo: null, score: null, winner };
}

let clock = 0;
function match(a: number, b: number, winner: number | null): BracketMatch {
    clock += 1;
    return {
        id: `${a}-${b}`,
        status: winner === null ? 'upcoming' : 'finished',
        bestOf: 1,
        beginAt: new Date(Date.UTC(2026, 10, 24, 0, clock)).toISOString(),
        teams: [team(a, winner === a), team(b, winner === b)],
        slug: null,
    };
}

function block(stage: ReturnType<typeof buildSwissStage>, record: string) {
    return stage.columns.flatMap((column) => column.blocks).find((item) => item.record === record);
}

describe('buildSwissStage', () => {
    test('an empty stage is six columns of TBD slots sized like a 16-team Swiss', () => {
        const stage = buildSwissStage([]);
        expect(stage.columns.map((column) => column.blocks.map((item) => item.record))).toEqual([
            ['0-0'],
            ['1-0', '0-1'],
            ['2-0', '1-1', '0-2'],
            ['3-0', '2-1', '1-2', '0-3'],
            ['3-1', '2-2', '1-3'],
            ['3-2', '2-3'],
        ]);
        expect((block(stage, '0-0') as SwissPool).matches).toHaveLength(8);
        expect((block(stage, '2-1') as SwissPool).matches).toHaveLength(3);
        expect((block(stage, '3-1') as SwissOutcome).size).toBe(3);
        expect((block(stage, '1-1') as SwissPool).matches.every((item) => item.status === 'tbd')).toBe(true);
    });

    test('places each match by the teams record before it and uses BO3 for decider pools', () => {
        const stage = buildSwissStage([match(1, 2, 1), match(3, 4, 3), match(1, 3, null), match(2, 4, 4)]);
        expect((block(stage, '0-0') as SwissPool).matches.slice(0, 2).map((item) => item.id)).toEqual(['1-2', '3-4']);
        expect((block(stage, '1-0') as SwissPool).matches[0].id).toBe('1-3');
        expect((block(stage, '0-1') as SwissPool).matches[0].id).toBe('2-4');
        expect((block(stage, '2-0') as SwissPool).bestOf).toBe(3);
        expect((block(stage, '1-1') as SwissPool).bestOf).toBe(1);
    });

    test('lists teams that reached three wins or three losses', () => {
        const stage = buildSwissStage([match(1, 2, 1), match(1, 3, 1), match(1, 4, 1), match(2, 5, 5), match(2, 6, 6)]);
        expect((block(stage, '3-0') as SwissOutcome).teams.map((item) => item.id)).toEqual([1]);
        expect((block(stage, '0-3') as SwissOutcome).teams.map((item) => item.id)).toEqual([2]);
    });
});
