import type { PolymarketEvent } from '@dimensiondev/polymarket/types';
import { describe, expect, it } from 'vitest';

import { parseTennisSetScores, resolveSportData } from '#/helpers/prediction/polymarket/resolveSportData.js';
import { SportScoreType } from '#/types/prediction.js';

function baseEvent(overrides: Partial<PolymarketEvent> = {}): PolymarketEvent {
    return {
        id: 'event-1',
        slug: 'nba-cle-nyk-2026-05-21',
        title: 'Cavaliers vs. Knicks',
        gameId: 20023812,
        leagueName: 'NBA',
        tags: [
            { id: 'sports', label: 'Sports', slug: 'sports' },
            { id: 'nba', label: 'NBA', slug: 'nba' },
            { id: 'games', label: 'Games', slug: 'games' },
            { id: 'basketball', label: 'Basketball', slug: 'basketball' },
        ],
        markets: [
            {
                sportsMarketType: 'moneyline',
                outcomes: '["Cavaliers","Knicks"]',
                teams: [
                    { name: 'Cavaliers', abbreviation: 'CLE' },
                    { name: 'Knicks', abbreviation: 'NYK' },
                ],
            },
        ],
        ...overrides,
    } as PolymarketEvent;
}

describe('resolveSportData', () => {
    it('uses the event league tag instead of the generic sports tag', () => {
        expect(resolveSportData(baseEvent())?.leagueSlug).toBe('nba');
    });

    it('falls back to the first non-generic sport tag when the league name is unavailable', () => {
        expect(resolveSportData(baseEvent({ leagueName: undefined }))?.leagueSlug).toBe('nba');
    });

    it('prefers leagueId when tag order puts the sport before the league', () => {
        const result = resolveSportData(
            baseEvent({
                leagueId: 'mlb',
                leagueName: undefined,
                tags: [
                    {
                        id: 'sports',
                        label: 'Sports',
                        slug: 'sports',
                        forceShow: false,
                        publishedAt: '',
                        createdAt: '',
                        updatedAt: '',
                    },
                    {
                        id: 'baseball',
                        label: 'Baseball',
                        slug: 'baseball',
                        forceShow: false,
                        publishedAt: '',
                        createdAt: '',
                        updatedAt: '',
                    },
                    {
                        id: 'mlb',
                        label: 'MLB',
                        slug: 'mlb',
                        forceShow: false,
                        publishedAt: '',
                        createdAt: '',
                        updatedAt: '',
                    },
                ],
            }),
        );

        expect(result?.leagueSlug).toBe('mlb');
    });

    it('parses score string as fallback when score_show is empty', () => {
        const result = resolveSportData(baseEvent({ score: '1-1', score_show: [] }));
        expect(result?.scores).toEqual([{ score: [1, 1] }]);
        expect(result?.scoreType).toBe(SportScoreType.Single);
    });

    it('parses score string as fallback when score_show is undefined', () => {
        const result = resolveSportData(baseEvent({ score: '2-0' }));
        expect(result?.scores).toEqual([{ score: [2, 0] }]);
        expect(result?.scoreType).toBe(SportScoreType.Single);
    });

    it('prefers score_show over score string', () => {
        const result = resolveSportData(
            baseEvent({
                score: '0-0',
                score_show: [{ score: [3, 2] }],
            }),
        );
        expect(result?.scores).toEqual([{ score: [3, 2] }]);
    });

    it('returns empty scores when both score_show and score are absent', () => {
        const result = resolveSportData(baseEvent());
        expect(result?.scores).toEqual([]);
    });

    it('passes penaltyShootout through to SportEventData', () => {
        const result = resolveSportData(baseEvent({ penaltyShootout: { home: [1, 0], away: [2] } }));
        expect(result?.penaltyShootout).toEqual({ home: [1, 0], away: [2] });
    });

    it('leaves penaltyShootout undefined when absent', () => {
        const result = resolveSportData(baseEvent());
        expect(result?.penaltyShootout).toBeUndefined();
    });

    describe('ended detection fallbacks', () => {
        it('detects ended via gameStatus = "finished"', () => {
            const result = resolveSportData(baseEvent({ ended: false, gameStatus: 'finished' }));
            expect(result?.ended).toBe(true);
        });

        it('detects ended via gameStatus = "2"', () => {
            const result = resolveSportData(baseEvent({ ended: false, gameStatus: '2' }));
            expect(result?.ended).toBe(true);
        });

        it('detects ended via finishedTimestamp', () => {
            const result = resolveSportData(baseEvent({ ended: false, finishedTimestamp: '2026-05-21T22:00:00Z' }));
            expect(result?.ended).toBe(true);
        });

        it('does not mark as ended when gameStatus = "live"', () => {
            const result = resolveSportData(baseEvent({ ended: false, gameStatus: 'live' }));
            expect(result?.ended).toBe(false);
        });

        it('does not mark as ended when no signals present', () => {
            const result = resolveSportData(baseEvent({ ended: false }));
            expect(result?.ended).toBe(false);
        });

        it('explicit ended = true still works', () => {
            const result = resolveSportData(baseEvent({ ended: true }));
            expect(result?.ended).toBe(true);
        });

        it('detects ended via closed + winResult (ATP tennis fallback)', () => {
            const result = resolveSportData(baseEvent({ ended: false, closed: true, winResult: 0 }));
            expect(result?.ended).toBe(true);
        });

        it('does not mark as ended when closed but no winResult', () => {
            const result = resolveSportData(baseEvent({ ended: false, closed: true }));
            expect(result?.ended).toBe(false);
        });
    });

    describe('team resolution', () => {
        it('falls back to event-level teams when the market teams are null (e.g. UFC)', () => {
            const result = resolveSportData(
                baseEvent({
                    markets: [
                        { sportsMarketType: 'moneyline', outcomes: '["Sean Strickland","Khamzat Chimaev"]' },
                    ] as PolymarketEvent['markets'],
                    drawTeams: [],
                    teams: [
                        { name: 'Sean Strickland', logo: 'https://example.com/sean.png' },
                        { name: 'Khamzat Chimaev', logo: 'https://example.com/khamzat.png' },
                    ],
                }),
            );
            expect(result?.homeTeam.logo).toBe('https://example.com/sean.png');
            expect(result?.awayTeam.logo).toBe('https://example.com/khamzat.png');
        });

        it('prefers per-market teams over event-level teams', () => {
            const result = resolveSportData(
                baseEvent({
                    markets: [
                        {
                            sportsMarketType: 'moneyline',
                            outcomes: '["Cavaliers","Knicks"]',
                            teams: [
                                { name: 'Cavaliers', logo: 'https://example.com/cle.png' },
                                { name: 'Knicks', logo: 'https://example.com/nyk.png' },
                            ],
                        },
                    ] as PolymarketEvent['markets'],
                    teams: [
                        { name: 'Wrong', logo: 'https://example.com/wrong-home.png' },
                        { name: 'Wrong', logo: 'https://example.com/wrong-away.png' },
                    ],
                }),
            );
            expect(result?.homeTeam.logo).toBe('https://example.com/cle.png');
            expect(result?.awayTeam.logo).toBe('https://example.com/nyk.png');
        });
    });

    describe('matches without a gameId (ITF tennis)', () => {
        const itfEvent = (overrides: Partial<PolymarketEvent> = {}) =>
            baseEvent({
                slug: 'itf-liu2-brunko1-2026-12-03',
                gameId: undefined,
                leagueName: 'ITF',
                teams: [
                    { name: 'LUCCA LIU', abbreviation: 'liu2' },
                    { name: 'Gianluca Brunkow', abbreviation: 'brunko1' },
                ],
                markets: [{ sportsMarketType: 'moneyline', outcomes: '["LUCCA LIU","Gianluca Brunkow"]' }],
                ...overrides,
            } as Partial<PolymarketEvent>);

        it('resolves sport data from the two players and the moneyline market', () => {
            const result = resolveSportData(itfEvent());
            expect(result?.gameId).toBeUndefined();
            expect(result?.homeTeam.name).toBe('LUCCA LIU');
            expect(result?.awayTeam.name).toBe('Gianluca Brunkow');
        });

        it('parses the raw set string into multiple sets', () => {
            const result = resolveSportData(itfEvent({ score: '4-6, 7-6(9-7), 0-0', live: true }));
            expect(result?.scoreType).toBe(SportScoreType.Multiple);
            expect(result?.scores).toEqual([
                { score: [4, 6], memo: undefined },
                { score: [7, 6], memo: [9, 7] },
                { score: [0, 0], memo: undefined },
            ]);
        });

        it('stays a non-sport event without a moneyline market', () => {
            expect(
                resolveSportData(itfEvent({ markets: [{ sportsMarketType: undefined }] } as Partial<PolymarketEvent>)),
            ).toBeUndefined();
        });

        it('stays a non-sport event without two teams', () => {
            expect(resolveSportData(itfEvent({ teams: undefined }))).toBeUndefined();
        });
    });

    describe('parseTennisSetScores', () => {
        it('returns undefined when any set is malformed', () => {
            expect(parseTennisSetScores('6-4, abc')).toBeUndefined();
        });

        it('parses a finished two-set match', () => {
            expect(parseTennisSetScores('6-1, 6-1')).toEqual([
                { score: [6, 1], memo: undefined },
                { score: [6, 1], memo: undefined },
            ]);
        });
    });
});
