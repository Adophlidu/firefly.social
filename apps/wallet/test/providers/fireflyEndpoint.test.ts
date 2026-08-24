import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FireflyEndpoint } from '#/providers/firefly/endpoint.js';

const fetchMock = vi.fn<typeof fetch>();

describe('FireflyEndpoint token identity search', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('requests fuzzy token identities for a company-name stock search', async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json({
                code: 0,
                data: [
                    {
                        is_stock: true,
                        chain_id: 1,
                        contract_address: '0xapple-identity',
                        name: 'Apple Inc.',
                        symbol: 'AAPL',
                    },
                ],
            }),
        );
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        const result = await endpoint.searchTokenInfos('Apple', true);
        const [input] = fetchMock.mock.calls[0] as [string, RequestInit];
        const url = new URL(input);

        expect(url.pathname).toBe('/v2/token/search');
        expect(Object.fromEntries(url.searchParams)).toEqual({ query: 'Apple', full: '0' });
        expect(result).toEqual([
            expect.objectContaining({ is_stock: true, chain_id: 1, contract_address: '0xapple-identity' }),
        ]);
    });
});
