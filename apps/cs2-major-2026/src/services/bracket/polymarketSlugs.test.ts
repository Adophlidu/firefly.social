import { describe, expect, test } from 'vitest';

import { findEventSlug, type GammaEvent, normalizeTeamName } from '#/services/bracket/polymarketSlugs.js';

const events: GammaEvent[] = [
    {
        slug: 'cs2-g2-fur-other',
        title: 'Counter-Strike: G2 vs FURIA (BO3) - BLAST Open',
        markets: [{ outcomes: '["G2 Esports", "FURIA"]', gameStartTime: '2026-11-02 10:00:00+00' }],
    },
    {
        slug: 'cs2-g2-fur-major',
        title: 'Counter-Strike: G2 vs FURIA (BO3) - PGL Singapore Major Playoffs',
        markets: [{ outcomes: ['FURIA', 'G2 Esports'], gameStartTime: '2026-12-10 08:00:00+00' }],
    },
];

describe('polymarket slug matching', () => {
    test('normalizes filler words away', () => {
        expect(normalizeTeamName('Team Vitality')).toBe(normalizeTeamName('Vitality'));
        expect(normalizeTeamName('G2 Esports')).toBe('g2');
    });

    test('matches the team pair in either order on the same day', () => {
        expect(findEventSlug(events, [{ name: 'G2' }, { name: 'FURIA' }], '2026-12-10T08:00:00Z')).toBe(
            'cs2-g2-fur-major',
        );
    });

    test('returns null when no event has the pair', () => {
        expect(findEventSlug(events, [{ name: 'NAVI' }, { name: 'FaZe' }], null)).toBeNull();
    });
});
