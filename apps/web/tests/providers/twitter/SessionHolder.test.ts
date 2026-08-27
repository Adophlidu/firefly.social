import { SessionType } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    logout: vi.fn(),
}));

vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    isServer: false,
}));
vi.mock('#/providers/twitter/Auth.js', () => ({
    TwitterAuthProvider: { logout: mocks.logout },
}));

import type { TwitterSession } from '#/providers/twitter/Session.js';
import { twitterSessionHolder } from '#/providers/twitter/SessionHolder.js';

function createSession(): TwitterSession {
    return {
        profileId: 'twitter-account',
        type: SessionType.Twitter,
    } as TwitterSession;
}

describe('TwitterSessionHolder', () => {
    beforeEach(() => {
        twitterSessionHolder.clearSession();
        mocks.logout.mockReset();
        mocks.logout.mockResolvedValue(undefined);
    });

    test('clears the local session synchronously when remote logout rejects', async () => {
        const onUnhandledRejection = vi.fn();
        process.on('unhandledRejection', onUnhandledRejection);
        try {
            await twitterSessionHolder.resumeSession(createSession());
            mocks.logout.mockRejectedValueOnce(new Error('logout failed'));

            const result = twitterSessionHolder.removeSession();

            expect(result).toBeUndefined();
            expect(twitterSessionHolder.session).toBeNull();
            await vi.waitFor(() => expect(mocks.logout).toHaveBeenCalledOnce());
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(onUnhandledRejection).not.toHaveBeenCalled();
        } finally {
            process.off('unhandledRejection', onUnhandledRejection);
        }
    });

    test('clears the local session without waiting for a hanging remote logout', async () => {
        await twitterSessionHolder.resumeSession(createSession());
        let finishLogout!: () => void;
        mocks.logout.mockReturnValueOnce(
            new Promise<void>((resolve) => {
                finishLogout = resolve;
            }),
        );

        const result = twitterSessionHolder.removeSession();

        expect(result).toBeUndefined();
        expect(twitterSessionHolder.session).toBeNull();
        await vi.waitFor(() => expect(mocks.logout).toHaveBeenCalledOnce());
        finishLogout();
        await vi.waitFor(() => expect(mocks.logout).toHaveBeenCalledOnce());
    });

    test('exposes remote logout as an awaitable operation', async () => {
        const failure = new Error('logout failed');
        mocks.logout.mockRejectedValueOnce(failure);

        await expect(twitterSessionHolder.logoutRemote()).rejects.toBe(failure);
    });
});
