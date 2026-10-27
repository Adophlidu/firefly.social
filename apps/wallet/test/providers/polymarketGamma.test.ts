import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { polymarketGammaEndpoint } from '#/providers/polymarket/gamma.js';

const fetchMock = vi.fn<typeof fetch>();

const CONDITION_ID = '0x010c0043707a7d6424d706ff95fd57486b000000000000000000000000000000';

function requestedParams(call: number) {
    const [input] = fetchMock.mock.calls[call] as [string, RequestInit];
    return Object.fromEntries(new URL(input, 'http://localhost').searchParams);
}

describe('polymarketGammaEndpoint.getMarketByConditionId', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('returns a v1 market from the first lookup', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ markets: [{ conditionId: '0xv1' }] }));

        const result = await polymarketGammaEndpoint.getMarketByConditionId('0xv1');

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(requestedParams(0)).toEqual({ condition_ids: '0xv1' });
        expect(result.ok).toBe(true);
        expect(result.data?.conditionId).toBe('0xv1');
    });

    it('retries with version=v2 when the default lookup finds no market', async () => {
        fetchMock
            .mockResolvedValueOnce(Response.json({ markets: [] }))
            .mockResolvedValueOnce(Response.json({ markets: [{ conditionId: CONDITION_ID }] }));

        const result = await polymarketGammaEndpoint.getMarketByConditionId(CONDITION_ID);

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(requestedParams(1)).toEqual({ condition_ids: CONDITION_ID, version: 'v2' });
        expect(result.ok).toBe(true);
        expect(result.data?.conditionId).toBe(CONDITION_ID);
    });

    it('fails when neither lookup finds the market', async () => {
        fetchMock
            .mockResolvedValueOnce(Response.json({ markets: [] }))
            .mockResolvedValueOnce(Response.json({ markets: [] }));

        const result = await polymarketGammaEndpoint.getMarketByConditionId('0xmissing');

        expect(result.ok).toBe(false);
    });
});
