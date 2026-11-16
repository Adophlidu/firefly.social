import { NOT_DEPEND_SECRET } from '@dimensiondev/constants/static';
import { TimeoutError } from '@dimensiondev/utils/error';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { fetchMock, originalFetch } = vi.hoisted(() => {
    const originalFetch = globalThis.fetch;
    const fetchMock = vi.fn<typeof fetch>();
    // The app fetch wrapper captures globalThis.fetch when it loads, so stub it first.
    globalThis.fetch = fetchMock;
    return { fetchMock, originalFetch };
});

const { FetchError } = await import('#/constants/error.js');
const { FarcasterSession } = await import('#/providers/farcaster/Session.js');
const { restoreFireflySession } = await import('#/services/restoreFireflySession.js');

function createRelaySession() {
    const now = Date.now();
    return new FarcasterSession(NOT_DEPEND_SECRET, NOT_DEPEND_SECRET, now, now, '', 'channel-token');
}

function jsonResponse(status: number, body: unknown) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

describe('restoreFireflySession (Farcaster)', () => {
    beforeEach(() => {
        fetchMock.mockReset();
    });

    afterAll(() => {
        globalThis.fetch = originalFetch;
    });

    it('rejects with TimeoutError when the backend reports the login timed out', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(400, { code: 400, error: ['Farcaster login timed out'] }));

        await expect(restoreFireflySession(createRelaySession())).rejects.toBeInstanceOf(TimeoutError);
    });

    it('keeps other failed responses as the FetchError the fetch wrapper throws', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(400, { code: 400, error: ['Invalid channel token'] }));

        const error = await restoreFireflySession(createRelaySession()).catch((error: unknown) => error);

        expect(error).toBeInstanceOf(FetchError);
        expect(error).not.toBeInstanceOf(TimeoutError);
        expect((error as InstanceType<typeof FetchError>).status).toBe(400);
        expect((error as InstanceType<typeof FetchError>).errorMessage).toBe('Invalid channel token');
    });

    it('keeps server errors as FetchError', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse(500, { code: 500, error: ['Internal error'] }));

        await expect(restoreFireflySession(createRelaySession())).rejects.toBeInstanceOf(FetchError);
    });
});
