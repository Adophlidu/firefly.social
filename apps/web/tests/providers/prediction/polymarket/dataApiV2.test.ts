import { PolymarketRankPeriod } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getPolymarketUserValue } from '#/providers/prediction/polymarket/getPolymarketUserValue.js';
import { getTopHolders } from '#/providers/prediction/polymarket/getTopHolders.js';
import { getUserRank } from '#/providers/prediction/polymarket/getUserRank.js';
import { getUserStats } from '#/providers/prediction/polymarket/getUserStats.js';
import { getVolumeTraded } from '#/providers/prediction/polymarket/getVolumeTraded.js';

const { fetchJsonMock } = vi.hoisted(() => ({ fetchJsonMock: vi.fn() }));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: fetchJsonMock }));

const USER = '0x5899e801ab9f461dfb21ffc018ed551484c1652e';
const CONDITION = '0x92efe61f28e62acc9fb53200866cbc83947a32680b06010766d6ec824de2ce6d';

function requestedUrl() {
    return new URL(String(fetchJsonMock.mock.calls[0]?.[0]), 'http://localhost');
}

beforeEach(() => {
    fetchJsonMock.mockReset();
});

// Polymarket Data API v1 is shut down on 2026-10-24; every call must go through /v2.
describe('Polymarket Data API v2', () => {
    test('getTopHolders queries /v2/holders by condition and maps snake_case rows', async () => {
        fetchJsonMock.mockResolvedValue({
            data: [
                {
                    token_id: '111',
                    holders: [
                        {
                            proxy_wallet: '0xholder',
                            bio: '',
                            token_id: '111',
                            pseudonym: 'Pseudo',
                            amount: 12.5,
                            display_username_public: true,
                            outcome_index: 1,
                            name: 'alice',
                            profile_image: 'https://img/a.png',
                            profile_image_optimized: 'https://img/a-opt.png',
                            verified: false,
                        },
                    ],
                },
            ],
            pagination: {},
        });

        const result = await getTopHolders({ ids: [CONDITION], limit: 20, minBalance: 1 });

        const url = requestedUrl();
        expect(url.pathname).toBe('/v2/holders');
        expect(url.searchParams.get('condition')).toBe(CONDITION);
        expect(url.searchParams.get('market')).toBeNull();
        expect(url.searchParams.get('min_balance')).toBe('1');
        expect(result).toEqual([
            {
                token: '111',
                holders: [
                    {
                        proxyWallet: '0xholder',
                        bio: '',
                        asset: '111',
                        pseudonym: 'Pseudo',
                        amount: 12.5,
                        displayUsernamePublic: true,
                        outcomeIndex: 1,
                        name: 'alice',
                        profileImage: 'https://img/a.png',
                        profileImageOptimized: 'https://img/a-opt.png',
                        verified: false,
                    },
                ],
            },
        ]);
    });

    test('getTopHolders throws on the { error } shape', async () => {
        fetchJsonMock.mockResolvedValue({ error: 'invalid condition id', code: 'invalid_request' });
        await expect(getTopHolders({ ids: ['0xdead'] })).rejects.toThrow('invalid condition id');
    });

    test('getUserStats reads biggest_win from /v2/user-stats', async () => {
        fetchJsonMock.mockResolvedValue({ data: { proxy_wallet: USER, trades: 56, biggest_win: 1.4748 } });

        await expect(getUserStats(USER)).resolves.toBe(1.4748);
        const url = requestedUrl();
        expect(url.pathname).toBe('/v2/user-stats');
        expect(url.searchParams.get('user')).toBe(USER);
    });

    test('getVolumeTraded reads the all-time volume from the user leaderboard row', async () => {
        fetchJsonMock.mockResolvedValue({ data: { user_id: USER, volume: 762.41185, pnl: -3.12 } });

        await expect(getVolumeTraded(USER)).resolves.toBe(762.41185);
        const url = requestedUrl();
        expect(url.origin).toBe('https://data-api.polymarket.com');
        expect(url.pathname).toBe('/v2/leaderboard');
        expect(url.searchParams.get('user')).toBe(USER);
        expect(url.searchParams.get('timePeriod')).toBe('ALL');
        expect(url.searchParams.get('orderBy')).toBe('VOL');
    });

    test('getUserRank reads both ranks for the requested period', async () => {
        fetchJsonMock.mockResolvedValue({
            data: {
                user_id: USER,
                pnl: -3.12,
                volume: 762.41,
                rank_pnl: 1200,
                rank_volume: 646,
                user_name: 'alice',
                profile_image: '',
            },
        });

        await expect(getUserRank(USER, PolymarketRankPeriod.OneWeek)).resolves.toEqual({
            pnl: -3.12,
            volume: 762.41,
            pnlRank: 1200,
            volumeRank: 646,
            userName: 'alice',
            avatarUrl: undefined,
        });
        const url = requestedUrl();
        expect(url.pathname).toBe('/v2/leaderboard');
        expect(url.searchParams.get('user')).toBe(USER);
        expect(url.searchParams.get('timePeriod')).toBe('week');
    });

    test('getUserRank returns null for a trader with no activity in the period', async () => {
        fetchJsonMock.mockResolvedValue({ data: null });

        await expect(getUserRank(USER, PolymarketRankPeriod.OneDay)).resolves.toBeNull();
    });

    test('getPolymarketUserValue reads data.value from /v2/value', async () => {
        fetchJsonMock.mockResolvedValue({ data: { proxy_wallet: USER, value: 4.2 } });

        await expect(getPolymarketUserValue(USER)).resolves.toBe(4.2);
        expect(requestedUrl().pathname).toMatch(/\/v2\/value$/);
    });

    test('getPolymarketUserValue falls back to 0 when the request fails', async () => {
        fetchJsonMock.mockRejectedValue(new Error('boom'));
        await expect(getPolymarketUserValue(USER)).resolves.toBe(0);
    });
});
