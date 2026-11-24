import { describe, expect, it, vi } from 'vitest';

import type { RequestFireflyApi } from '#/app/fireflyApi.js';
import { createPolymarketAccountApi, POLYMARKET_ACCOUNT_NOT_FOUND } from '#/polymarket/account.js';
import { polymarketEventPath, polymarketProfilePath } from '#/polymarket/paths.js';

function apiWith(...responses: Array<unknown | Error>) {
    const request = vi.fn(async () => {
        const next = responses.shift();
        if (next instanceof Error) throw next;
        return next;
    });
    return { request, api: createPolymarketAccountApi(request as unknown as RequestFireflyApi) };
}

describe('polymarket paths', () => {
    it('encodes and trims the slug or address', () => {
        expect(polymarketEventPath(' a b ')).toBe('/polymarket/event/a%20b');
        expect(polymarketProfilePath('0xabc')).toBe('/polymarket/profile/0xabc');
    });

    it('rejects an empty value instead of opening a broken page', () => {
        expect(() => polymarketEventPath('  ')).toThrow('EVENT_SLUG_REQUIRED');
        expect(() => polymarketProfilePath('')).toThrow('PROFILE_ADDRESS_REQUIRED');
    });
});

describe('createPolymarketAccountApi', () => {
    it('treats an account without a proxy address as missing', async () => {
        const { api } = apiWith({ address: '0x1', proxyAddress: '' });
        await expect(api.fetchPolymarketAccount()).rejects.toThrow(POLYMARKET_ACCOUNT_NOT_FOUND);
    });

    it('creates the account when the user has none', async () => {
        const { api, request } = apiWith(new Error('nope'), { address: '0x1', proxyAddress: '0xproxy' });

        await expect(api.ensurePolymarketProxyAddress()).resolves.toBe('0xproxy');
        expect(request).toHaveBeenLastCalledWith('/polymarket/v1/polymarket/createAccount', {
            method: 'POST',
            body: {},
        });
    });

    it('reads the wallet balance without a token', async () => {
        const { api, request } = apiWith({ wallet: 'w', balance: 1, cash_balance: 1, position_balance: 0 });

        await api.fetchPolymarketWalletBalance(' 0xproxy ');
        expect(request).toHaveBeenCalledWith('/v1/polymarket/wallet/balance', {
            auth: false,
            query: { address: '0xproxy', proxy: true },
            signal: undefined,
        });
    });
});
