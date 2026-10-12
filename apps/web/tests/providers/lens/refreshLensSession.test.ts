import { afterEach, describe, expect, it, vi } from 'vitest';

import { LensSession } from '#/providers/lens/Session.js';
import { refreshLensSession } from '#/providers/lens/refreshLensSession.js';

const mocks = vi.hoisted(() => ({
    autoLoginWithPrivy: vi.fn(),
    fetchJson: vi.fn(),
    getSessionFromStorage: vi.fn(),
    retryOnAutoRefreshError: vi.fn(),
}));

vi.mock('#/providers/lens/autoLoginWithPrivy.js', () => ({ autoLoginWithPrivy: mocks.autoLoginWithPrivy }));
vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));

afterEach(() => {
    vi.clearAllMocks();
});

describe('refreshLensSession', () => {
    it('refreshes directly without attaching the stale access token', async () => {
        mocks.fetchJson.mockResolvedValue({
            data: {
                value: {
                    __typename: 'AuthenticationTokens',
                    accessToken: 'new-access-token',
                    refreshToken: 'new-refresh-token',
                    idToken: 'new-id-token',
                },
            },
        });
        const oldSession = new LensSession(
            '0xprofile',
            'old-access-token',
            1,
            2,
            'old-refresh-token',
            '0xowner',
            'old-id',
        );

        const session = await refreshLensSession(oldSession);

        expect(session.token).toBe('new-access-token');
        expect(session.refreshToken).toBe('new-refresh-token');
        expect(session.identityToken).toBe('new-id-token');
        const [[url, init]] = mocks.fetchJson.mock.calls as [[string, RequestInit]];
        const body = JSON.parse(String(init.body)) as { operationName: string; variables: unknown };
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toBeUndefined();
        expect(body.operationName).toBe('FireflyLensRefresh');
        expect(body.variables).toEqual({ request: { refreshToken: 'old-refresh-token' } });
        expect(mocks.autoLoginWithPrivy).not.toHaveBeenCalled();
    });
});
