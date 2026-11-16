import { Source } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SessionExpiredError } from '#/constants/error.js';
import { EVENT_FIREFLY_SESSION_EXPIRED } from '#/constants/event.js';
import { SessionManager } from '#/providers/bsky/SessionManager.js';

const mocks = vi.hoisted(() => ({
    session: {
        did: 'did:plc:deleted',
        serviceUrl: 'https://bsky.social',
        sessionPayload: { accessJwt: 'access', refreshJwt: 'refresh' },
    },
    captureException: vi.fn(),
    dispatchCustomEvent: vi.fn(),
    updateCurrentSessionToStorage: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({ isServer: false }));
vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime_error' },
}));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: () => mocks.session }));
vi.mock('#/providers/bsky/getPdsServiceUrlFromSession.js', () => ({
    getPdsServiceUrlFromSession: () => new URL('https://pds.example'),
}));
vi.mock('#/helpers/updateCurrentSessionToStorage.js', () => ({
    updateCurrentSessionToStorage: mocks.updateCurrentSessionToStorage,
}));
vi.mock('#/helpers/dispatchCustomEvents.js', () => ({ dispatchCustomEvent: mocks.dispatchCustomEvent }));

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

function requestUrl(input: RequestInfo | URL) {
    return input instanceof Request ? input.url : String(input);
}

beforeEach(() => {
    mocks.captureException.mockReset();
    mocks.dispatchCustomEvent.mockReset();
    mocks.updateCurrentSessionToStorage.mockReset();
});
afterEach(() => vi.restoreAllMocks());

describe('Bsky SessionManager.fetchHandler refresh failures', () => {
    it('signs out a deleted account instead of reporting a runtime error', async () => {
        const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
            if (requestUrl(input).endsWith('/xrpc/com.atproto.server.refreshSession')) {
                return json(
                    { error: 'InvalidRequest', message: 'Could not find user info for account: did:plc:deleted' },
                    400,
                );
            }
            return json({ error: 'ExpiredToken', message: 'Token has expired' }, 400);
        });

        await expect(new SessionManager().fetchHandler('/xrpc/app.bsky.feed.getTimeline')).rejects.toBeInstanceOf(
            SessionExpiredError,
        );

        expect(fetch).toHaveBeenCalledTimes(2);
        expect(requestUrl(fetch.mock.calls[1][0])).toBe('https://bsky.social/xrpc/com.atproto.server.refreshSession');
        expect(mocks.dispatchCustomEvent).toHaveBeenCalledWith(EVENT_FIREFLY_SESSION_EXPIRED, { source: Source.Bsky });
        expect(mocks.captureException).not.toHaveBeenCalled();
        expect(mocks.updateCurrentSessionToStorage).not.toHaveBeenCalled();
    });

    it.each([
        ['an unrelated InvalidRequest', () => json({ error: 'InvalidRequest', message: 'Bad input' }, 400)],
        ['a server error', () => json({ error: 'InternalServerError', message: 'Internal Server Error' }, 500)],
        ['rate limiting', () => json({ error: 'RateLimitExceeded', message: 'Rate Limit Exceeded' }, 429)],
    ])('keeps the session on %s and returns the original response', async (_, refreshResponse) => {
        vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
            if (requestUrl(input).endsWith('/xrpc/com.atproto.server.refreshSession')) return refreshResponse();
            return json({ error: 'ExpiredToken', message: 'Token has expired' }, 400);
        });

        const response = await new SessionManager().fetchHandler('/xrpc/app.bsky.feed.getTimeline');

        expect(response.status).toBe(400);
        expect(mocks.dispatchCustomEvent).not.toHaveBeenCalled();
        expect(mocks.captureException).toHaveBeenCalledOnce();
    });
});
