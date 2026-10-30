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
});
