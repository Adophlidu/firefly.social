import { describe, expect, test } from 'vitest';

import { buildPlayoffs } from '#/app/cs2/services/bracket/playoffs.js';
import type { BracketMatch } from '#/app/cs2/services/bracket/types.js';

function named(name: string, id: string) {
    const match: BracketMatch = {
        id,
        status: 'upcoming',
        bestOf: 3,
        beginAt: null,
        teams: [
            { id: 1, name: 'A', logo: null, score: null, winner: false },
            { id: 2, name: 'B', logo: null, score: null, winner: false },
        ],
        slug: null,
    };
    return { name, match };
}

describe('buildPlayoffs', () => {
    test('sorts named matches into their slots and fills the rest with TBD', () => {
        const rounds = buildPlayoffs([
            named('Quarterfinal 3: A vs B', 'q3'),
            named('Semifinal 1: A vs B', 's1'),
            named('Third place decider: A vs B', 't'),
            named('Grand final: A vs B', 'f'),
        ]);
        expect(rounds.map((round) => round.key)).toEqual(['quarterfinals', 'semifinals', 'thirdPlace', 'final']);
        expect(rounds.map((round) => round.matches.length)).toEqual([4, 2, 1, 1]);
        expect(rounds[0].matches[2].id).toBe('q3');
        expect(rounds[0].matches[0].status).toBe('tbd');
        expect(rounds[1].matches[0].id).toBe('s1');
        expect(rounds[2].matches[0].id).toBe('t');
        expect(rounds[3].matches[0].id).toBe('f');
    });
});
