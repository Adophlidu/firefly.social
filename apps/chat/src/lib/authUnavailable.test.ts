import { afterEach, describe, expect, it, vi } from 'vitest';

import { EVE_HOST } from '#/constants.js';
import { fetchRetryingAuthUnavailable, installAuthUnavailableRetry } from '#/lib/authUnavailable.js';

function jsonResponse(status: number, body: unknown, headers?: Record<string, string>): Response {
    return new Response(JSON.stringify(body), { status, headers });
}

const unavailable = () =>
    jsonResponse(
        503,
        { ok: false, code: 'auth_unavailable', error: 'The login could not be checked right now.' },
        {
            'retry-after': '5',
        },
    );

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete (globalThis as { __fireflyAuthUnavailableRetry?: true }).__fireflyAuthUnavailableRetry;
});

describe('fetchRetryingAuthUnavailable', () => {
    it('retries an auth outage after Retry-After, then returns the next response', async () => {
        vi.useFakeTimers();
        const fetchMock = vi.fn(async () => unavailable());
        fetchMock.mockResolvedValueOnce(unavailable()).mockResolvedValueOnce(jsonResponse(200, { ok: true }));

        const pending = fetchRetryingAuthUnavailable(fetchMock, `${EVE_HOST}/api/sessions/s/history`);
        await vi.advanceTimersByTimeAsync(5_000);

        const response = await pending;
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(response.status).toBe(200);
    });

    it('stops after two retries and returns the last 503', async () => {
        vi.useFakeTimers();
        const fetchMock = vi.fn(async () => unavailable());

        const pending = fetchRetryingAuthUnavailable(fetchMock, `${EVE_HOST}/api/sessions/s/history`);
        await vi.advanceTimersByTimeAsync(10_000);

        const response = await pending;
        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(response.status).toBe(503);
    });

    it('does not retry a quota outage or any other status', async () => {
        const fetchMock = vi.fn(async () =>
            jsonResponse(503, { ok: false, code: 'quota_unavailable', error: 'Quota could not be checked.' }),
        );

        const response = await fetchRetryingAuthUnavailable(fetchMock, `${EVE_HOST}/api/sessions/s/history`);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(response.status).toBe(503);
    });

    it('waits five seconds when Retry-After is not readable', async () => {
        vi.useFakeTimers();
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(jsonResponse(503, { ok: false, code: 'auth_unavailable', error: 'down' }))
            .mockResolvedValueOnce(jsonResponse(200, { ok: true }));

        const pending = fetchRetryingAuthUnavailable(fetchMock, `${EVE_HOST}/eve/v1/session`);
        await vi.advanceTimersByTimeAsync(4_999);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);

        await expect(pending).resolves.toMatchObject({ status: 200 });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('stops waiting when the request is aborted', async () => {
        vi.useFakeTimers();
        const fetchMock = vi.fn(async () => unavailable());
        const controller = new AbortController();

        const pending = fetchRetryingAuthUnavailable(fetchMock, `${EVE_HOST}/api/sessions/s/history`, {
            signal: controller.signal,
        });
        const aborted = expect(pending).rejects.toMatchObject({ name: 'AbortError' });
        controller.abort();
        await vi.advanceTimersByTimeAsync(5_000);

        await aborted;
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});

describe('installAuthUnavailableRetry', () => {
    it('retries agent requests and leaves every other host alone', async () => {
        vi.useFakeTimers();
        const native = vi
            .fn()
            .mockResolvedValueOnce(unavailable())
            .mockResolvedValueOnce(jsonResponse(200, { ok: true, events: [] }))
            .mockResolvedValueOnce(jsonResponse(503, { ok: false, code: 'auth_unavailable', error: 'down' }));
        vi.stubGlobal('fetch', native);
        delete (globalThis as { __fireflyAuthUnavailableRetry?: true }).__fireflyAuthUnavailableRetry;
        installAuthUnavailableRetry();

        const agent = fetch(`${EVE_HOST}/api/sessions/s/history`);
        await vi.advanceTimersByTimeAsync(5_000);
        await expect(agent).resolves.toMatchObject({ status: 200 });
        expect(native).toHaveBeenCalledTimes(2);

        const other = await fetch('https://example.com/v1/account');
        expect(other.status).toBe(503);
        expect(native).toHaveBeenCalledTimes(3);
    });
});
