import { afterEach, describe, expect, it, vi } from 'vitest';

import { FireflyLensSession } from '#/providers/firefly-lens/Session.js';

const mocks = vi.hoisted(() => ({
    executeFireflyLensGraphQL: vi.fn(),
    fetchFireflyLensSession: vi.fn(),
}));

vi.mock('#/providers/firefly-lens/fireflyLensGraphQL.js', () => ({
    executeFireflyLensGraphQL: mocks.executeFireflyLensGraphQL,
}));
vi.mock('#/providers/firefly-lens/fetchFireflyLensSession.js', () => ({
    fetchFireflyLensSession: mocks.fetchFireflyLensSession,
}));

import {
    FireflyLensSessionUnavailableError,
    refreshFireflyLensSession,
} from '#/providers/firefly-lens/refreshSession.js';

function createSession(refreshToken = 'old-refresh-token') {
    return new FireflyLensSession('firefly-profile', 'old-access-token', 1, 2, refreshToken, '0xFIRE', 'old-id-token');
}

afterEach(() => {
    vi.resetAllMocks();
});

describe('refreshFireflyLensSession', () => {
    it('refreshes through the public GraphQL mutation and preserves Firefly identity', async () => {
        mocks.executeFireflyLensGraphQL.mockResolvedValue({
            data: {
                value: {
                    __typename: 'AuthenticationTokens',
                    accessToken: 'new-access-token',
                    refreshToken: 'new-refresh-token',
                    idToken: 'new-id-token',
                },
            },
        });

        const refreshed = await refreshFireflyLensSession(createSession());

        expect(refreshed).toMatchObject({
            profileId: 'firefly-profile',
            token: 'new-access-token',
            refreshToken: 'new-refresh-token',
            address: '0xFIRE',
            identityToken: 'new-id-token',
        });
        expect(mocks.executeFireflyLensGraphQL).toHaveBeenCalledWith(
            'FireflyLensRefresh',
            expect.stringContaining('mutation FireflyLensRefresh'),
            { request: { refreshToken: 'old-refresh-token' } },
        );
    });

    it('falls back to the backend session after a forbidden refresh result', async () => {
        const recovered = createSession('recovered-refresh-token');
        mocks.executeFireflyLensGraphQL.mockResolvedValue({
            data: { value: { __typename: 'ForbiddenError', reason: 'expired' } },
        });
        mocks.fetchFireflyLensSession.mockResolvedValue(recovered);

        await expect(refreshFireflyLensSession(createSession())).resolves.toBe(recovered);
        expect(mocks.fetchFireflyLensSession).toHaveBeenCalledOnce();
    });

    it.each(['Invalid JWT format', 'ExpiredSignature'])(
        'falls back after an SDK invariant error (%s)',
        async (message) => {
            const recovered = createSession('recovered-refresh-token');
            mocks.executeFireflyLensGraphQL.mockResolvedValue({ errors: [{ message }] });
            mocks.fetchFireflyLensSession.mockResolvedValue(recovered);

            await expect(refreshFireflyLensSession(createSession())).resolves.toBe(recovered);
        },
    );

    it('preserves non-authentication GraphQL errors', async () => {
        mocks.executeFireflyLensGraphQL.mockResolvedValue({ errors: [{ message: 'Invalid request' }] });

        await expect(refreshFireflyLensSession(createSession())).rejects.toThrow('Invalid request');
        expect(mocks.fetchFireflyLensSession).not.toHaveBeenCalled();
    });

    it('rejects an expired session without a refresh token', async () => {
        await expect(refreshFireflyLensSession(createSession(''))).rejects.toBeInstanceOf(
            FireflyLensSessionUnavailableError,
        );
        expect(mocks.executeFireflyLensGraphQL).not.toHaveBeenCalled();
    });
});
