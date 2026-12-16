import { describe, expect, it } from 'vitest';

import { type Cs2State, mapLeaderboard, resolveActivityStatus } from '#/app/cs2/services/cs2Major/index.js';

const state: Cs2State = {
    phase: 'live',
    period: 1,
    periodStart: '2026-11-24T00:00:00.000Z',
    periodEnd: '2026-12-06T00:00:00.000Z',
    activityEnd: '2026-12-14T00:00:00.000Z',
    joined: false,
    qualified: false,
    unmet: [],
    checked: false,
};

describe('resolveActivityStatus', () => {
    it('maps the backend phase', () => {
        expect(resolveActivityStatus({ ...state, phase: 'upcoming' })).toBe('not_started');
        expect(resolveActivityStatus({ ...state, phase: 'ended' })).toBe('ended');
        expect(resolveActivityStatus(state, Date.parse('2026-12-01T00:00:00Z'))).toBe('active');
    });

    it('ends a live phase once activityEnd has passed', () => {
        expect(resolveActivityStatus(state, Date.parse('2026-12-14T00:00:01Z'))).toBe('ended');
    });
});

describe('mapLeaderboard', () => {
    it('parses pnl strings and keeps the per-row reward', () => {
        const page = mapLeaderboard(
            {
                period: 2,
                total: 21,
                list: [
                    {
                        rank: 1,
                        accountId: 'a1',
                        walletAddress: ' 0xabc ',
                        displayName: 'brian',
                        avatar: null,
                        pnl: '12.34000000',
                        rewardUsd: 350,
                    },
                    { rank: 6, accountId: 'abcdefghij', displayName: ' ', avatar: 'x', pnl: '-1.5', rewardUsd: null },
                ],
                self: null,
            },
            10,
        );
        expect(page.period).toBe(2);
        expect(page.totalPages).toBe(3);
        expect(page.items[0]).toMatchObject({
            id: 'a1',
            walletAddress: '0xabc',
            pnl: 12.34,
            reward: 350,
            nickname: 'brian',
        });
        expect(page.items[1]).toMatchObject({
            id: 'abcdefghij',
            walletAddress: null,
            pnl: -1.5,
            reward: null,
            nickname: 'abcdefgh',
        });
        expect(page.self).toBeNull();
    });

    it('maps an unqualified self row to zero pnl and no rank', () => {
        const page = mapLeaderboard(
            {
                period: 1,
                total: 0,
                list: null,
                self: {
                    qualified: false,
                    unmet: ['wallet'],
                    checked: true,
                    rank: null,
                    pnl: null,
                    rewardUsd: null,
                    displayName: 'me',
                    avatar: null,
                },
            },
            10,
        );
        expect(page.items).toEqual([]);
        expect(page.self).toMatchObject({ rank: null, pnl: 0, qualified: false, checked: true, nickname: 'me' });
    });
});
