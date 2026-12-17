import { FireflyApiError } from '@dimensiondev/utils/error';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FireflyEndpoint } from '#/providers/firefly/endpoint.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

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

describe('FireflyEndpoint polymarket auto-redeem', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function lastRequestBody(): Record<string, unknown> {
        const [, input] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
        return JSON.parse(String(input.body)) as Record<string, unknown>;
    }

    it('requests a challenge for the given action', async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json({
                code: 0,
                data: { message: 'Polymarket auto-redeem authorization\nAction: enable', expires_at: 1760000300 },
            }),
        );
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        const result = await endpoint.polymarketAutoRedeemChallenge('enable');
        const [input] = fetchMock.mock.calls[0] as [string, RequestInit];

        expect(new URL(input).pathname).toBe('/polymarket/v2/polymarket/auto-redeem/challenge');
        expect(lastRequestBody()).toEqual({ action: 'enable' });
        expect(result.message).toContain('Action: enable');
        expect(result.expires_at).toBe(1760000300);
    });

    it.each(['enable', 'disable'] as const)('submits the signed challenge to the %s endpoint', async (action) => {
        fetchMock.mockResolvedValueOnce(
            Response.json({ code: 0, data: { hash: '0xabc', status: 'success', error_message: null } }),
        );
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        const result = await endpoint.polymarketSetAutoRedeem(action, {
            original_message: 'challenge message',
            signature_message: '0xdef',
        });
        const [input] = fetchMock.mock.calls[0] as [string, RequestInit];

        expect(new URL(input).pathname).toBe(`/polymarket/v2/polymarket/auto-redeem/${action}`);
        expect(lastRequestBody()).toEqual({ original_message: 'challenge message', signature_message: '0xdef' });
        expect(result.status).toBe('success');
        expect(result.hash).toBe('0xabc');
    });

    it('treats success with an empty hash as success (already in the target state)', async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json({ code: 0, data: { hash: '', status: 'success', error_message: null } }),
        );
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        await expect(
            endpoint.polymarketSetAutoRedeem('disable', {
                original_message: 'challenge message',
                signature_message: '0xdef',
            }),
        ).resolves.toMatchObject({ status: 'success', hash: '' });
    });

    it('throws the backend error_message when the update fails', async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json({
                code: 0,
                data: { hash: '', status: 'failed', error_message: 'auto redeem update failed' },
            }),
        );
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        await expect(
            endpoint.polymarketSetAutoRedeem('enable', { original_message: 'm', signature_message: '0x1' }),
        ).rejects.toThrow('auto redeem update failed');
    });

    it('surfaces the error envelope of a rate-limited request', async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json({ code: 429, error: ['24-hour auto redeem update limit reached'] }, { status: 429 }),
        );
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        await expect(
            endpoint.polymarketSetAutoRedeem('enable', { original_message: 'm', signature_message: '0x1' }),
        ).rejects.toThrow('24-hour auto redeem update limit reached');
    });
});

describe('FireflyEndpoint submitFreeGasTransaction', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    const body = {
        txId: 'tx-1',
        chainId: 137,
        txType: FreeGasTxType.TokenTransfer,
        nonce: 6,
        tx: {
            from: '0x0000000000000000000000000000000000000001',
            to: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
            data: '0x',
            gas: '0x5208',
            value: '0x0',
        },
    };

    it('throws a status error when a gateway returns a non-JSON 504 response', async () => {
        fetchMock.mockResolvedValueOnce(new Response('<html>504 Gateway Time-out</html>', { status: 504 }));
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        await expect(endpoint.submitFreeGasTransaction(body)).rejects.toThrow(
            'Free-gas request failed with status 504',
        );
    });

    it('throws a status error when a non-OK JSON response omits the error field', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ message: 'Internal server error' }, { status: 500 }));
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        await expect(endpoint.submitFreeGasTransaction(body)).rejects.toThrow(
            'Free-gas request failed with status 500',
        );
    });

    it('throws a plain Error (not FireflyApiError) on JSON 408 and 5xx responses containing error', async () => {
        const endpoint = new FireflyEndpoint({ baseURL: 'https://api.example.com' });

        fetchMock.mockResolvedValueOnce(Response.json({ code: 408, error: ['Request Timeout'] }, { status: 408 }));
        const timeoutError = await endpoint.submitFreeGasTransaction(body).catch((error: unknown) => error);
        expect(timeoutError).toBeInstanceOf(Error);
        expect(timeoutError).not.toBeInstanceOf(FireflyApiError);
        expect((timeoutError as Error).message).toBe('Request Timeout');

        fetchMock.mockResolvedValueOnce(Response.json({ code: 1000, error: ['Unknown exception'] }, { status: 500 }));
        const serverError = await endpoint.submitFreeGasTransaction(body).catch((error: unknown) => error);
        expect(serverError).toBeInstanceOf(Error);
        expect(serverError).not.toBeInstanceOf(FireflyApiError);
        expect((serverError as Error).message).toBe('Unknown exception');

        fetchMock.mockResolvedValueOnce(Response.json({ code: 2652, error: ['Gateway error'] }, { status: 502 }));
        const badGatewayError = await endpoint.submitFreeGasTransaction(body).catch((error: unknown) => error);
        expect(badGatewayError).toBeInstanceOf(Error);
        expect(badGatewayError).not.toBeInstanceOf(FireflyApiError);
        expect((badGatewayError as Error).message).toBe('Gateway error');
    });
});
