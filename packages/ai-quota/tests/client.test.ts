import { afterEach, describe, expect, it, vi } from 'vitest';

import { createAiQuotaClient } from '../src/client.ts';

const quotaPayload = {
    code: 0,
    data: { totalCredits: '100', usedCredits: '40', remainingCredits: '60' },
};

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

afterEach(() => {
    vi.useRealTimers();
});

describe('createAiQuotaClient', () => {
    it('caches soft gets within the TTL and single-flights concurrent requests', async () => {
        const fetch = vi.fn(() => Promise.resolve(jsonResponse(quotaPayload)));
        const client = createAiQuotaClient({
            baseUrl: 'https://api.example',
            getAccessToken: async () => 'token',
            cacheTtlMs: 60_000,
            fetch,
        });

        const [a, b] = await Promise.all([client.getQuota(), client.getQuota()]);
        expect(a).toEqual(quotaPayload.data);
        expect(b).toEqual(quotaPayload.data);
        expect(fetch).toHaveBeenCalledTimes(1);

        await client.getQuota();
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('bypasses the TTL when force is set and still coalesces in-flight forces', async () => {
        const fetch = vi.fn(() => Promise.resolve(jsonResponse(quotaPayload)));
        const client = createAiQuotaClient({
            baseUrl: 'https://api.example',
            getAccessToken: async () => 'token',
            cacheTtlMs: 60_000,
            fetch,
        });

        await client.getQuota();
        expect(fetch).toHaveBeenCalledTimes(1);

        const [forcedA, forcedB] = await Promise.all([
            client.getQuota({ force: true }),
            client.getQuota({ force: true }),
        ]);
        expect(forcedA).toEqual(quotaPayload.data);
        expect(forcedB).toEqual(quotaPayload.data);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('refetches for a forced get when a soft request is already in flight', async () => {
        const stale = { code: 0, data: { totalCredits: '0', usedCredits: '0', remainingCredits: '0' } };
        let releaseStale: (response: Response) => void = () => {};
        const fetch = vi
            .fn<() => Promise<Response>>()
            .mockImplementationOnce(
                () =>
                    new Promise<Response>((resolve) => {
                        releaseStale = resolve;
                    }),
            )
            .mockImplementation(() => Promise.resolve(jsonResponse(quotaPayload)));
        const client = createAiQuotaClient({
            baseUrl: 'https://api.example',
            getAccessToken: async () => 'token',
            fetch,
        });

        const soft = client.getQuota();
        await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
        // e.g. a redeem finished while the first load was still running.
        const forcedA = client.getQuota({ force: true });
        const forcedB = client.getQuota({ force: true });
        releaseStale(jsonResponse(stale));

        expect(await soft).toEqual(stale.data);
        expect(await forcedA).toEqual(quotaPayload.data);
        expect(await forcedB).toEqual(quotaPayload.data);
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(client.peekQuota()).toEqual(quotaPayload.data);
    });

    it('notifies subscribers when the quota cache updates', async () => {
        const fetch = vi.fn(() => Promise.resolve(jsonResponse(quotaPayload)));
        const client = createAiQuotaClient({
            baseUrl: 'https://api.example',
            getAccessToken: async () => 'token',
            fetch,
        });
        const listener = vi.fn();
        client.subscribe(listener);

        await client.getQuota();
        expect(listener).toHaveBeenCalled();
        expect(client.peekQuota()).toEqual(quotaPayload.data);
    });

    it('sends the bearer token on requests', async () => {
        const fetch = vi.fn(() => Promise.resolve(jsonResponse(quotaPayload)));
        const client = createAiQuotaClient({
            baseUrl: 'https://api.example/',
            getAccessToken: async () => 'abc',
            fetch,
        });

        await client.getQuota();
        expect(fetch).toHaveBeenCalledWith(
            'https://api.example/v1/ai/quota',
            expect.objectContaining({
                headers: expect.any(Headers),
            }),
        );
        const headers = (fetch.mock.calls[0]?.[1] as RequestInit).headers as Headers;
        expect(headers.get('Authorization')).toBe('Bearer abc');
    });

    it('cools down soft gets after a failure and lets force bypass', async () => {
        vi.useFakeTimers();
        const fetch = vi
            .fn()
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
            .mockResolvedValue(jsonResponse(quotaPayload));
        const client = createAiQuotaClient({
            baseUrl: 'https://api.example',
            getAccessToken: async () => 'tok',
            errorCooldownMs: 15_000,
            fetch,
        });

        await expect(client.getQuota()).rejects.toThrow('Failed to fetch');
        expect(fetch).toHaveBeenCalledTimes(1);

        await expect(client.getQuota()).rejects.toThrow('Failed to fetch');
        expect(fetch).toHaveBeenCalledTimes(1);

        await expect(client.getQuota({ force: true })).resolves.toEqual(quotaPayload.data);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('uses the live global fetch so wrappers installed later still apply', async () => {
        const wrapped = vi.fn(() => Promise.resolve(jsonResponse(quotaPayload)));
        const original = globalThis.fetch;
        globalThis.fetch = wrapped as typeof globalThis.fetch;

        try {
            const client = createAiQuotaClient({
                baseUrl: 'https://api.example',
                getAccessToken: async () => 'tok',
            });
            // Install a second wrapper after the client exists — the live lookup must see it.
            const after = vi.fn((input: RequestInfo | URL, init?: RequestInit) => wrapped(input, init));
            globalThis.fetch = after as typeof globalThis.fetch;

            await client.getQuota();
            expect(after).toHaveBeenCalledTimes(1);
            expect(wrapped).toHaveBeenCalledTimes(1);
        } finally {
            globalThis.fetch = original;
        }
    });
    it('aborts a hung request after the timeout and publishes the failure', async () => {
        const fetch = vi.fn(
            (_input: RequestInfo | URL, init?: RequestInit) =>
                new Promise<Response>((_resolve, reject) => {
                    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
                }),
        );
        const client = createAiQuotaClient({
            baseUrl: 'https://api.example',
            getAccessToken: async () => 'tok',
            requestTimeoutMs: 10,
            fetch,
        });

        await expect(client.getQuota()).rejects.toThrow();
        expect(client.getSnapshot()).toMatchObject({ isLoading: false, quota: null, quotaUpdatedAt: null });
        expect(client.getSnapshot().error).toBeInstanceOf(Error);
    });
});
