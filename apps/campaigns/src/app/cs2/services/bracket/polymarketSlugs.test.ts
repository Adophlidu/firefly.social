import { afterEach, describe, expect, test, vi } from 'vitest';

import {
    fetchCs2GammaEvents,
    findEventSlug,
    type GammaEvent,
    normalizeTeamName,
} from '#/app/cs2/services/bracket/polymarketSlugs.js';

vi.mock('next/cache.js', () => ({ unstable_cache: <T>(fn: T) => fn }));

afterEach(() => {
    vi.unstubAllGlobals();
});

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

    test.each([
        ['THE ONE', '1WIN'],
        ['BB Team', 'BetBoom Team'],
        ['PVISION', 'PARIVISION'],
    ])('matches %s when Polymarket lists it as %s', (fullName, outcome) => {
        const event: GammaEvent = {
            slug: 'cs2-aliased',
            title: 'Counter-Strike - PGL Major Singapore Stage 3',
            markets: [{ outcomes: ['Aurora Gaming', outcome], gameStartTime: '2026-12-02 11:40:00+00' }],
        };
        const teams: Parameters<typeof findEventSlug>[1] = [
            { name: 'AUR', fullName: 'Aurora Gaming' },
            { name: 'X', fullName },
        ];
        expect(findEventSlug([event], teams, '2026-12-02T11:44:28Z')).toBe('cs2-aliased');
    });

    test('loads closed events past the first 500, newest first', async () => {
        const closed = Array.from({ length: 694 }, (_, i) => ({ slug: `closed-${i}`, title: '' }));
        const fetchMock = vi.fn(async (input: string) => {
            const params = new URL(input).searchParams;
            const offset = Number(params.get('offset'));
            const source = params.get('closed') === 'true' ? closed : [];
            return Response.json(source.slice(offset, offset + Number(params.get('limit'))));
        });
        vi.stubGlobal('fetch', fetchMock);

        expect(await fetchCs2GammaEvents()).toHaveLength(694);
        const closedUrl = fetchMock.mock.calls.map(([url]) => url).find((url) => url.includes('closed=true'));
        expect(closedUrl).toContain('order=endDate&ascending=false');
    });
});
